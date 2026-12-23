import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Enabled walls for the Earn page (no secrets, no links). */
export const GET = route(async () => ({
  offerwalls: await query(
    `SELECT slug, name, category, description, logo, logo_dark, is_new FROM offerwalls
     WHERE enabled AND app_id <> '' ORDER BY sort, id`
  ),
}));
