import { route, body, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { SUSPENDED } from "@/lib/guard";
import { rankFor } from "@/lib/rankPerks";
import { activate, cancel, cardDetails } from "@/lib/vgc";

export const dynamic = "force-dynamic";

/** The member's own card details. */
export const GET = route(async (_req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  return cardDetails(user.id);
});

/** Activate the card for the fee of the member's rank, or cancel it. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  const b = await body<{ action?: string; fee?: number }>(req);
  if ((await one("SELECT banned FROM users WHERE id = $1", [user.id]))?.banned) throw new HttpError(403, SUSPENDED);
  if (b.action === "activate") await activate(user.id, async (q) => (await rankFor(user.id, q)).tier, b.fee);
  else if (b.action === "cancel") await cancel(user.id);
  else throw new HttpError(400, "Unknown action.");
});
