import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { scoreBreakdown, cashCents } from "@/lib/economy";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const users = await query("SELECT id, email, name, created_at FROM users WHERE role = 'user' ORDER BY created_at DESC LIMIT 200");
  return {
    users: await Promise.all(
      users.map(async (u) => {
        const b = await scoreBreakdown(u.id);
        return { ...u, points: b.score, correct: b.correctCount, errors: b.errorCount, cashCents: await cashCents(u.id) };
      })
    ),
  };
}, { admin: true });
