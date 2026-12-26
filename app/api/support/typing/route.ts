import { route, HttpError } from "@/lib/api";
import { setTyping } from "@/lib/support";

/** The member is typing a message to Support. */
export const POST = route(async (_req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  await setTyping(user.id, false);
});
