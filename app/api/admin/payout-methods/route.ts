import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { MIN_CASHOUT } from "@/lib/rewards";
import { checkLogo } from "@/lib/payoutLogoCheck";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  methods: await query("SELECT * FROM payout_methods ORDER BY sort, id"),
}), { admin: true });

export const POST = route(async (req) => {
  const b = await body<{ name?: string; description?: string; field_label?: string; min_points?: number; logo?: string }>(req);
  const name = String(b.name ?? "").trim().slice(0, 60);
  const label = String(b.field_label ?? "").trim().slice(0, 60) || "Account";
  const min = Math.trunc(Number(b.min_points ?? MIN_CASHOUT));
  if (!name) throw new HttpError(400, "Name the cash-out option, e.g. PayPal.");
  if (!(min >= MIN_CASHOUT)) throw new HttpError(400, `The minimum can't be below ${MIN_CASHOUT} points.`);
  const row = await one(
    `INSERT INTO payout_methods (name, description, field_label, min_points, logo, sort)
     VALUES ($1,$2,$3,$4,$5,(SELECT COALESCE(max(sort),0)+1 FROM payout_methods)) RETURNING id`,
    [name, String(b.description ?? "").trim().slice(0, 200), label, min, checkLogo(b.logo)]
  );
  return { id: row!.id };
}, { admin: true });
