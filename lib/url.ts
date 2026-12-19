/** Compare-friendly form of a URL: same page regardless of http/https, www, #hash, trailing slash. */
export function normalizeUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const path = u.pathname.replace(/\/+$/, "") || "";
  return `${host}${u.port ? ":" + u.port : ""}${path}${u.search}`;
}

export const normalizeText = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export const hostOf = (raw: string): string | null => {
  try {
    return new URL(raw).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

/** True when `host` is the allowed host or one of its subdomains. */
export const sameSite = (host: string, allowed: string) => {
  const h = host.toLowerCase().replace(/^www\./, "");
  return h === allowed || h.endsWith("." + allowed);
};

export const FIELD_LIMIT = 100;
