import { route, body, HttpError } from "@/lib/api";
import { query, one } from "@/lib/db";

export const POST = route(async (req, _ctx, user) => {
  if (user.role === "admin") throw new HttpError(400, "Admins cannot appeal.");
  const { message } = await body<{ message?: string }>(req);
  const msg = (message || "").trim();
  if (msg.length < 10) throw new HttpError(400, "Please write at least 10 characters.");
  if (msg.length > 2000) throw new HttpError(400, "Message too long.");

  const existing = await one(
    "SELECT id FROM appeals WHERE user_id = $1 AND status = 'pending'",
    [user.id]
  );
  if (existing) throw new HttpError(409, "You already have a pending appeal.");

  await query(
    "INSERT INTO appeals (user_id, message) VALUES ($1, $2)",
    [user.id, msg]
  );
  return { ok: true };
});
