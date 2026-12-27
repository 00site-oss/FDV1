/** The site's real address. A new domain is set with NEXT_PUBLIC_SITE_URL. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.fdollar.site").replace(/\/$/, "");
export const SITE_HOST = new URL(SITE_URL).hostname;
const DOMAIN = SITE_HOST.replace(/^www\./, "");

const under = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** Is this FlyDollar's own address? "fdollar.site.example.com" and look-alikes are not. */
export const isOfficial = (host: string) => under(host.toLowerCase(), DOMAIN) || under(host.toLowerCase(), "fdollar.site");

/** Where the site may run: its own address, our previews and test machines, and Google Translate. Anywhere else it's a copy. */
export const mayRunOn = (host: string) =>
  isOfficial(host) || under(host, "vercel.app") || under(host, "localhost") || under(host, "translate.goog") || /^(127|10|192\.168)\./.test(host) || host === "";

/** The host of whatever someone typed or pasted ("fdollar.site/login", "https://…"), or null when it isn't an address. */
export function hostOf(text: string): string | null {
  const t = text.trim();
  if (!t || /\s/.test(t) || !t.includes(".")) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") ? u.hostname.replace(/\.$/, "") : null;
  } catch { return null; }
}

/** A CFN# the way it's compared: capital letters and digits only, without "CFN" in front. */
export const plainCfn = (s: string) => s.toUpperCase().replace(/^\s*CFN\s*[#:]?/, "").replace(/[^A-Z0-9]/g, "");
