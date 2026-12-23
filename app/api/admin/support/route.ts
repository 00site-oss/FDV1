import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Every conversation: the ones waiting for an answer first. */
export const GET = route(async () => ({
  threads: await query(
    `SELECT u.id AS user_id, u.email, u.name, u.banned, m.body, m.created_at, m.from_staff, NOT m.from_staff AS waiting
     FROM (SELECT DISTINCT ON (user_id) * FROM support_messages ORDER BY user_id, id DESC) m
     JOIN users u ON u.id = m.user_id
     ORDER BY m.from_staff, m.id DESC LIMIT 200`
  ),
}), { admin: true });
