import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { checkLogo } from "@/lib/payoutLogoCheck";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  methods: await query("SELECT * FROM payout_methods ORDER BY sort, id"),
}), { admin: true });

export const POST = route(async (req) => {
  const b = await body<{ name?: string; description?: string; field_label?: string; min_points?: number; logo?: string; kind?: string; points_per_credit?: number }>(req);
  const kind = b.kind === "credits" ? "credits" : "payout";
  const rate = Math.trunc(Number(b.points_per_credit ?? 1000));
  if (kind === "credits" && !(rate >= 1 && rate <= 10_000_000)) throw new HttpError(400, "Points per credit must be 1 or more.");
  const name = String(b.name ?? "").trim().slice(0, 60);
  const label = kind === "credits" ? "FlyDollar Credits" : String(b.field_label ?? "").trim().slice(0, 60) || "Account";
  const min = Math.trunc(Number(b.min_points ?? 1000));
  if (!name) throw new HttpError(400, "Name the cash-out option, e.g. PayPal.");
  if (!(min >= 1 && min <= 100_000_000)) throw new HttpError(400, "The minimum must be a whole number of points, 1 or more.");
  const row = await one(
    `INSERT INTO payout_methods (name, description, field_label, min_points, logo, kind, points_per_credit, sort)
     VALUES ($1,$2,$3,$4,$5,$6,$7,(SELECT COALESCE(max(sort),0)+1 FROM payout_methods)) RETURNING id`,
    [name, String(b.description ?? "").trim().slice(0, 200), label, kind === "credits" ? Math.max(min, rate) : min,
     checkLogo(b.logo || (kind === "credits" ? "flycredits" : "")), kind, rate]
  );
  return { id: row!.id };
}, { admin: true });
