import bcrypt from "bcryptjs";
import { route, body, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { checkAccount } from "@/lib/guard";

export const POST = route(async (req) => {
  const b = await body<{ email?: string; password?: string }>(req);
  const email = (b.email ?? "").trim().toLowerCase();
  const u = await one<{ id: number; role: string; password_hash: string }>(
    "SELECT id, role, password_hash FROM users WHERE email = $1",
    [email]
  );
  if (!u || !(await bcrypt.compare(b.password ?? "", u.password_hash)))
    throw new HttpError(401, "Incorrect email or password.");
  await checkAccount(u.id, req);
  await createSession(u.id);
  return { ok: true, role: u.role };
}, { public: true });
