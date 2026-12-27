import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { EDITABLE, HASH_ALGOS } from "@/lib/offerwalls";

export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<Record<string, unknown>>(req);
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const k of EDITABLE) {
    if (!(k in b)) continue;
    let v: unknown = b[k];
    if (k === "enabled" || k === "paused" || k === "is_new" || k === "logo_dark") v = !!v;
    else if (k === "logo") {
      v = String(v ?? "").trim();
      if (v && !/^(https:\/\/[^\s"'<>]+|\/[\w\-./]+)$/.test(v as string) || (v as string).length > 1000)
        throw new HttpError(400, "The logo must be an https:// image link.");
    }
    else if (k === "min_tier") {
      if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 3) throw new HttpError(400, "Pick a rank.");
    }
    else if (k === "sort") v = Math.trunc(Number(v) || 0);
    else if (k === "multiplier") {
      v = Number(v);
      if (!((v as number) > 0 && (v as number) <= 1000)) throw new HttpError(400, "Multiplier must be above 0.");
    } else if (k === "max_points_per_usd") {
      v = Number(v);
      if (!((v as number) >= 0 && (v as number) <= 1e7)) throw new HttpError(400, "Points-per-$ check must be 0 or more.");
    } else if (k === "category") {
      if (v !== "offers" && v !== "surveys") throw new HttpError(400, "Category must be offers or surveys.");
    } else if (k === "hash_algo" || k === "iframe_sig_algo") {
      if (!HASH_ALGOS.includes(v as never)) throw new HttpError(400, "Unknown hash type.");
    } else {
      v = String(v ?? "").trim().slice(0, k === "iframe_url" || k === "postback_query" ? 1000 : 300);
      if (k === "name" && !v) throw new HttpError(400, "Name can't be empty.");
      if (k === "iframe_url" && v && !/^https:\/\//.test(v as string)) throw new HttpError(400, "The wall link must start with https://");
    }
    vals.push(v);
    sets.push(`${k} = $${vals.length}`);
  }
  if (!sets.length) throw new HttpError(400, "Nothing to change.");
  vals.push(id);
  const before = await one("SELECT paused FROM offerwalls WHERE id = $1", [id]);
  const row = await one(`UPDATE offerwalls SET ${sets.join(", ")} WHERE id = $${vals.length} RETURNING *`, vals);
  if (!row) throw new HttpError(404, "Offerwall not found.");
  if (row.enabled && (!row.app_id || !row.iframe_url)) {
    await query("UPDATE offerwalls SET enabled = false, paused = $2 WHERE id = $1", [id, before!.paused]);
    throw new HttpError(400, "Saved, but switched off: add the app/placement id and wall link before switching it on.");
  }
  if (row.enabled && (row.hash_algo !== "none" || row.iframe_sig_algo !== "none") && !row.secret) {
    await query("UPDATE offerwalls SET enabled = false, paused = $2 WHERE id = $1", [id, before!.paused]);
    throw new HttpError(400, "Saved, but switched off: this wall checks a signature, so paste the network's secret key (CPX: Security Hash) first.");
  }
  if (row.enabled && row.hash_algo === "none" && !row.allowed_ips)
    return { ok: true, warning: "This wall has no signature check or IP list, so anyone who learns the postback link could add points. Set a hash or allowed IPs." };
  return { ok: true };
}, { admin: true });

export const DELETE = route(async (_req, ctx) => {
  const id = toId(ctx.params.id);
  if (await one("SELECT 1 FROM offer_conversions WHERE offerwall_id = $1 LIMIT 1", [id]))
    throw new HttpError(409, "This offerwall has earnings history, so it can't be deleted. Switch it off instead.");
  await query("DELETE FROM offerwalls WHERE id = $1", [id]);
  return { ok: true };
}, { admin: true });
