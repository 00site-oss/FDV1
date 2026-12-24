import { query } from "@/lib/db";

/** Two-letter country codes that have a flag in /public/flags. */
export const COUNTRY_RE = /^[a-z]{2}$/;

export function cleanCountry(v: unknown): string {
  const c = String(v ?? "").trim().toLowerCase();
  return COUNTRY_RE.test(c) && c !== "xx" && c !== "t1" ? c : "";
}

/** Visitor's country from the hosting / CDN headers, if the host sends one. */
export function countryFromRequest(req: Request): string {
  const h = req.headers;
  for (const k of ["cf-ipcountry", "x-vercel-ip-country", "x-country-code", "cloudfront-viewer-country", "x-appengine-country", "x-geo-country"]) {
    const c = cleanCountry(h.get(k));
    if (c) return c;
  }
  return "";
}

/** Where a member or visitor is: the country on the account, else the one of this request. '' = unknown. */
export const countryOf = (user: { country: string } | null | undefined, req: Request) => user?.country || countryFromRequest(req);

/** Fill in a user's country from the request if we don't know it yet. */
export async function rememberCountry(userId: number, req: Request) {
  const c = countryFromRequest(req);
  if (c) await query("UPDATE users SET country = $1 WHERE id = $2 AND country = ''", [c, userId]);
}
