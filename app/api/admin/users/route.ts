import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { balance, ratingFor } from "@/lib/stats";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const users = await query("SELECT id, email, name, created_at FROM users WHERE role = 'user' ORDER BY created_at DESC LIMIT 200");
  return {
    users: await Promise.all(
      users.map(async (u) => ({
        ...u,
        points: await balance(u.id),
        overall: (await ratingFor(u.id)).overall,
      }))
    ),
  };
}, { admin: true });
