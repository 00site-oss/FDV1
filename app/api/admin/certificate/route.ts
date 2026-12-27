import { HttpError, route, body } from "@/lib/api";
import { one, query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The certificate number (CFN#) shown on the Authenticity page and in the tag. */
export const GET = route(async () => await one("SELECT cfn, COALESCE(to_char(issued, 'YYYY-MM-DD'), '') AS issued, shown FROM certificate WHERE id = 1"), { admin: true });

export const PUT = route(async (req) => {
  const b = await body<{ cfn?: unknown; issued?: unknown; shown?: unknown }>(req);
  const cfn = String(b.cfn ?? "").trim().replace(/^CFN\s*[#:]?\s*/i, "");
  if (cfn.length > 40 || (cfn && !/^[a-z0-9][a-z0-9 ./_-]*$/i.test(cfn))) throw new HttpError(400, "The CFN# can have up to 40 letters, digits, spaces, dots, slashes and dashes.");
  const issued = String(b.issued ?? "");
  if (issued && (!/^\d{4}-\d{2}-\d{2}$/.test(issued) || Number.isNaN(Date.parse(issued)) || new Date(issued).toISOString().slice(0, 10) !== issued)) throw new HttpError(400, "Pick a real date.");
  await query("UPDATE certificate SET cfn = $1, issued = $2, shown = $3 WHERE id = 1", [cfn, issued || null, b.shown === true]);
}, { admin: true });
