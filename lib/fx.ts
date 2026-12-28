import { one, query } from "./db";

/** Shows balances in the member's own currency. Points stay the real amount (1,000 = $1), this is only for display. */
const BY_CURRENCY: Record<string, string> = {
  USD: "us as bq ec fm gu io mh mp pr pw sv tc tl um vg vi zw pa",
  EUR: "ad at ax be bl cp cy de ee es fi fr gf gp gr hr ic ie it lt lu lv mc me mf mq mt nl pm pt re si sk sm tf va xk yt bg",
  GBP: "gb gg im je gs",
  AUD: "au cc cx hm ki nf nr tv",
  NZD: "nz ck nu pn tk",
  CHF: "ch li",
  DKK: "dk fo gl",
  NOK: "no bv sj",
  XCD: "ag ai dm gd kn lc ms vc",
  XCG: "cw sx",
  XOF: "bf bj ci gw ml ne sn tg",
  XAF: "cf cg cm ga gq td",
  XPF: "nc pf wf",
  MAD: "ma eh",
  ILS: "il ps",
  AED: "ae",
  AFN: "af",
  ALL: "al",
  AMD: "am",
  AOA: "ao",
  ARS: "ar",
  AWG: "aw",
  AZN: "az",
  BAM: "ba",
  BBD: "bb",
  BDT: "bd",
  BHD: "bh",
  BIF: "bi",
  BMD: "bm",
  BND: "bn",
  BOB: "bo",
  BRL: "br",
  BSD: "bs",
  BTN: "bt",
  BWP: "bw",
  BYN: "by",
  BZD: "bz",
  CAD: "ca",
  CDF: "cd",
  CLP: "cl",
  CNY: "cn",
  COP: "co",
  CRC: "cr",
  CUP: "cu",
  CVE: "cv",
  CZK: "cz",
  DJF: "dj",
  DOP: "do",
  DZD: "dz",
  EGP: "eg",
  ERN: "er",
  ETB: "et",
  FJD: "fj",
  FKP: "fk",
  GEL: "ge",
  GHS: "gh",
  GIP: "gi",
  GMD: "gm",
  GNF: "gn",
  GTQ: "gt",
  GYD: "gy",
  HKD: "hk",
  HNL: "hn",
  HTG: "ht",
  HUF: "hu",
  IDR: "id",
  INR: "in",
  IQD: "iq",
  IRR: "ir",
  ISK: "is",
  JMD: "jm",
  JOD: "jo",
  JPY: "jp",
  KES: "ke",
  KGS: "kg",
  KHR: "kh",
  KMF: "km",
  KRW: "kr",
  KWD: "kw",
  KYD: "ky",
  KZT: "kz",
  LAK: "la",
  LBP: "lb",
  LKR: "lk",
  LRD: "lr",
  LSL: "ls",
  LYD: "ly",
  MDL: "md",
  MGA: "mg",
  MKD: "mk",
  MMK: "mm",
  MNT: "mn",
  MOP: "mo",
  MRU: "mr",
  MUR: "mu",
  MVR: "mv",
  MWK: "mw",
  MXN: "mx",
  MYR: "my",
  MZN: "mz",
  NAD: "na",
  NGN: "ng",
  NIO: "ni",
  NPR: "np",
  OMR: "om",
  PEN: "pe",
  PGK: "pg",
  PHP: "ph",
  PKR: "pk",
  PLN: "pl",
  PYG: "py",
  QAR: "qa",
  RON: "ro",
  RSD: "rs",
  RUB: "ru",
  RWF: "rw",
  SAR: "sa",
  SBD: "sb",
  SCR: "sc",
  SDG: "sd",
  SEK: "se",
  SGD: "sg",
  SHP: "sh",
  SLE: "sl",
  SOS: "so",
  SRD: "sr",
  SSP: "ss",
  STN: "st",
  SYP: "sy",
  SZL: "sz",
  THB: "th",
  TJS: "tj",
  TMT: "tm",
  TND: "tn",
  TOP: "to",
  TRY: "tr",
  TTD: "tt",
  TWD: "tw",
  TZS: "tz",
  UAH: "ua",
  UGX: "ug",
  UYU: "uy",
  UZS: "uz",
  VES: "ve",
  VND: "vn",
  VUV: "vu",
  WST: "ws",
  YER: "ye",
  ZAR: "za",
  ZMW: "zm",
};
const CURRENCY = new Map(Object.entries(BY_CURRENCY).flatMap(([cur, list]) => list.split(" ").map((c) => [c, cur] as const)));

export type Fx = { currency: string; rate: number };
type Rates = Record<string, number>;

const HOUR = 3600_000;
let cache: { rates: Rates; at: number } | null = null; // at = when this server last looked

/** What $1 is in each currency. Fetched once a day from ExchangeRate-API's free service (it asks for a link, see the Cash out page). */
async function rates(): Promise<Rates> {
  if (cache && Date.now() - cache.at < HOUR) return cache.rates;
  const saved = await one<{ rates: Rates; at: Date }>("SELECT rates, at FROM fx_rates WHERE id = 1");
  let now = saved?.rates ?? {};
  if (!saved || Date.now() - new Date(saved.at).getTime() > 20 * HOUR) {
    try {
      const res = await fetch(process.env.FX_URL || "https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(4000), cache: "no-store" });
      const d = await res.json();
      if (d?.result !== "success" || d.rates?.USD !== 1) throw new Error("unexpected answer");
      now = d.rates;
      await query("INSERT INTO fx_rates (id, rates, at) VALUES (1,$1,now()) ON CONFLICT (id) DO UPDATE SET rates = $1, at = now()", [JSON.stringify(now)]);
    } catch (e) {
      console.error("Exchange rates:", (e as Error).message);
      if (saved && Date.now() - new Date(saved.at).getTime() > 7 * 24 * HOUR) now = {}; // too old to show: dollars instead
    }
  }
  cache = { rates: now, at: Date.now() };
  return now;
}

/** Currency and rate for a country; dollars when either is unknown. */
export async function fxFor(country: string): Promise<Fx> {
  const currency = CURRENCY.get(country) ?? "USD";
  const rate = currency === "USD" ? 1 : Number((await rates())[currency]);
  return rate > 0 && Number.isFinite(rate) ? { currency, rate } : { currency: "USD", rate: 1 };
}
