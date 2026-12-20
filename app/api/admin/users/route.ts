import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { scoreBreakdown, cashCents } from "@/lib/economy";
import { enforceStanding } from "@/lib/suspension";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const users = await query("SELECT id, email, name, created_at FROM users WHERE role = 'user' ORDER BY created_at DESC LIMIT 200");
  return {
    users: await Promise.all(
      users.map(async (u) => {
        const [b, s, cash] = await Promise.all([scoreBreakdown(u.id), enforceStanding(u.id, undefined, { visit: false }), cashCents(u.id)]);
        return { ...u, points: b.score, correct: b.correctCount, errors: b.errorCount, cashCents: cash,
                 accountScore: s.accountScore, badDays: s.badDays, suspended: s.suspended };
      })
    ),
  };
}, { admin: true });
