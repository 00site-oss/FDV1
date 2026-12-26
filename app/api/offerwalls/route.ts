import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Walls for the Earn page (no secrets, no links). `paused` ones are shown as temporarily disabled. */
export const GET = route(async () => ({
  offerwalls: await query(
    `SELECT slug, name, category, description, logo, logo_dark, is_new, paused FROM offerwalls
     WHERE paused OR (enabled AND app_id <> '') ORDER BY paused, sort, id`
  ),
}));
