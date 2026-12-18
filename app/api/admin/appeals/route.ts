import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const GET = route(async () => {
  const appeals = await query(`
    SELECT a.id, a.message, a.status, a.created_at, a.reviewed_at,
           u.id AS user_id, u.email, u.name, u.suspended
    FROM appeals a
    JOIN users u ON u.id = a.user_id
    ORDER BY a.created_at DESC
    LIMIT 200
  `);
  return { appeals };
}, { admin: true });
