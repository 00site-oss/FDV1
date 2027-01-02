import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { rankOf } from "@/lib/rank";
import { rankCounts } from "@/lib/rankPerks";
import { ARRIVED } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  users: (await query(
    `SELECT u.id, u.email, u.name, u.created_at, u.banned, u.chat_muted, u.country, u.chat_role, u.chat_can_delete, u.flag, u.flag_note, u.trusted, ${rankCounts("u.id")} AS counts,
            COALESCE((SELECT sum(delta) FROM points_ledger l WHERE l.user_id = u.id AND ${ARRIVED}),0)::float8 AS balance,
            COALESCE((SELECT sum(delta) FROM points_ledger l WHERE l.user_id = u.id AND kind IN ('offer','reversal') AND ${ARRIVED}),0)::float8 AS earned,
            (SELECT count(*)::int FROM offer_conversions c WHERE c.user_id = u.id AND c.kind = 'credit') AS offers,
            COALESCE((SELECT sum(points) FROM withdrawals w WHERE w.user_id = u.id AND w.status = 'paid'),0)::int AS paid_points
     FROM users u WHERE u.role = 'user' AND u.deleted_at IS NULL ORDER BY u.created_at DESC LIMIT 500`
  )).map(({ counts, ...u }) => ({ ...u, completion: rankOf(counts).completion.rate })),
}), { admin: true });
