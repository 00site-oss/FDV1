import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  log: await query("SELECT id, slug, ip, query, ok, result, created_at, retried_at FROM postback_log ORDER BY id DESC LIMIT 200"),
}), { admin: true });
