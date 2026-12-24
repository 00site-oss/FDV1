import { route, body } from "@/lib/api";
import { one, query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The VPN check's key (never sent back) and how its last lookup went. */
export const GET = route(async () => one("SELECT vpn_key <> '' AS has_key, last_status, last_at FROM guard_settings WHERE id = 1"), { admin: true });

export const PUT = route(async (req) => {
  const key = String((await body<{ key?: string }>(req)).key ?? "").trim().slice(0, 100);
  await query("UPDATE guard_settings SET vpn_key = $1, last_status = '', last_at = NULL WHERE id = 1", [key]);
  return { ok: true };
}, { admin: true });
