import bcrypt from "bcryptjs";
import { route, body, HttpError } from "@/lib/api";
import { tx, one } from "@/lib/db";
import { createSession } from "@/lib/auth";

export const POST = route(async (req) => {
  const b = await body<{ email?: string; password?: string; name?: string }>(req);
  const email = (b.email ?? "").trim().toLowerCase();
  const password = b.password ?? "";
  const name = (b.name ?? "").trim().slice(0, 60) || null;
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");
  if (await one("SELECT 1 FROM users WHERE email = $1", [email]))
    throw new HttpError(409, "An account with this email already exists.");

  const hash = await bcrypt.hash(password, 10);
  const user = await tx(async (q) => {
    const [u] = await q(
      "INSERT INTO users (email, name, password_hash) VALUES ($1,$2,$3) RETURNING id, role",
      [email, name, hash]
    );
    await q("INSERT INTO points_ledger (user_id, delta, reason) VALUES ($1, 1, 'Signup bonus')", [u.id]);
    return u;
  });
  await createSession(user.id);
  return { ok: true, role: user.role };
}, { public: true });
