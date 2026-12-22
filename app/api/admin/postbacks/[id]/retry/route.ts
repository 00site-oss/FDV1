import { route, toId, HttpError } from "@/lib/api";
import { retryPostback } from "@/lib/offerwalls";

/** Admin: process a refused postback again with the same data (after fixing settings such as the secret). */
export const POST = route(async (_req, ctx) => {
  const r = await retryPostback(toId(ctx.params.id));
  if (!r.ok) throw new HttpError(r.status >= 400 && r.status < 500 ? r.status : 400, `Still refused: ${r.note}`);
  return { ok: true, note: r.note };
}, { admin: true });
