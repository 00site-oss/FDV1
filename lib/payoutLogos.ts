/**
 * Logos for cash-out options. An option uses the logo the admin picked, or one matched from its
 * name (e.g. "LTC" → Litecoin), or a link to an image. Files live in public/pay.
 */
export type LogoDef = {
  key: string;
  label: string; // shown next to the icon
  match: string[]; // words in the option name that select this logo (checked longest first)
  icon?: string; // file in /pay
  kind?: "icon" | "coin" | "multi" | "payeer" | "perfectmoney" | "amazon" | "text";
  color?: string; // label colour
};

export const LOGOS: LogoDef[] = [
  { key: "crypto", label: "Crypto", match: ["crypto", "cryptocurrency", "altcoins", "coins"], kind: "multi" },
  { key: "usdt", label: "Tether", match: ["usdt", "tether"], icon: "usdt", color: "#1f2328" },
  { key: "usdc", label: "USD Coin", match: ["usdc", "usd coin"], icon: "usdc", color: "#1f2328" },
  { key: "bch", label: "Bitcoin Cash", match: ["bitcoin cash", "bch"], icon: "bch", color: "#1f2328" },
  { key: "btc", label: "Bitcoin", match: ["bitcoin", "btc"], icon: "btc", color: "#1f2328" },
  { key: "eth", label: "ethereum", match: ["ethereum", "eth"], icon: "eth", color: "#3c3c3d" },
  { key: "ltc", label: "Litecoin", match: ["litecoin", "ltc"], icon: "ltc", color: "#1f2328" },
  { key: "doge", label: "Dogecoin", match: ["dogecoin", "doge"], icon: "doge", kind: "coin" },
  { key: "sol", label: "Solana", match: ["solana", "sol"], icon: "sol", color: "#000" },
  { key: "trx", label: "TRON", match: ["tron", "trx"], icon: "trx", color: "#1f2328" },
  { key: "bnb", label: "BNB", match: ["bnb", "binance coin", "bsc"], icon: "bnb", color: "#1f2328" },
  { key: "matic", label: "Polygon", match: ["polygon", "matic", "pol"], icon: "matic", color: "#1f2328" },
  { key: "xrp", label: "XRP", match: ["xrp", "ripple"], icon: "xrp", color: "#1f2328" },
  { key: "ada", label: "Cardano", match: ["cardano", "ada"], icon: "ada", color: "#1f2328" },
  { key: "dash", label: "Dash", match: ["dash"], icon: "dash", color: "#1f2328" },
  { key: "xmr", label: "Monero", match: ["monero", "xmr"], icon: "xmr", color: "#1f2328" },
  { key: "dai", label: "DAI", match: ["dai"], icon: "dai", color: "#1f2328" },
  { key: "paypal", label: "PayPal", match: ["paypal"], icon: "paypal", color: "#002991" },
  { key: "payeer", label: "Payeer", match: ["payeer"], kind: "payeer" },
  { key: "perfectmoney", label: "Perfect Money", match: ["perfect money", "perfectmoney", "pm"], kind: "perfectmoney" },
  { key: "amazon", label: "amazon", match: ["amazon"], kind: "amazon" },
  { key: "binance", label: "Binance Pay", match: ["binance"], icon: "binance", color: "#1f2328" },
  { key: "venmo", label: "Venmo", match: ["venmo"], icon: "venmo", color: "#008cff" },
  { key: "cashapp", label: "Cash App", match: ["cash app", "cashapp"], icon: "cashapp", color: "#1f2328" },
  { key: "zelle", label: "Zelle", match: ["zelle"], icon: "zelle", color: "#6d1ed4" },
  { key: "googlepay", label: "Google Pay", match: ["google pay", "gpay"], icon: "googlepay", color: "#3c4043" },
  { key: "googleplay", label: "Google Play", match: ["google play"], icon: "googleplay", color: "#3c4043" },
  { key: "applepay", label: "Apple Pay", match: ["apple pay"], icon: "applepay", color: "#000" },
  { key: "steam", label: "Steam", match: ["steam"], icon: "steam", color: "#1b2838" },
  { key: "visa", label: "Visa", match: ["visa"], icon: "visa", color: "#1a1f71" },
  { key: "mastercard", label: "Mastercard", match: ["mastercard"], icon: "mastercard", color: "#1f2328" },
  { key: "payoneer", label: "Payoneer", match: ["payoneer"], icon: "payoneer", color: "#ff4800" },
  { key: "wise", label: "Wise", match: ["wise", "transferwise"], icon: "wise", color: "#163300" },
  { key: "revolut", label: "Revolut", match: ["revolut"], icon: "revolut", color: "#191c1f" },
  { key: "webmoney", label: "WebMoney", match: ["webmoney"], icon: "webmoney", color: "#036cb5" },
  { key: "playstation", label: "PlayStation", match: ["playstation", "psn"], icon: "playstation", color: "#0070d1" },
  { key: "roblox", label: "Roblox", match: ["roblox", "robux"], icon: "roblox", color: "#000" },
];

const byKey = new Map(LOGOS.map((l) => [l.key, l]));
const words = LOGOS.flatMap((l) => l.match.map((m) => ({ m, l }))).sort((a, b) => b.m.length - a.m.length);

/** The logo to show for an option: picked logo, image link, or matched from the name. */
export function resolveLogo(name: string, logo?: string | null): LogoDef | { kind: "image"; url: string; label: string } | null {
  if (logo && /^https:\/\//.test(logo)) return { kind: "image", url: logo, label: name };
  if (logo && byKey.has(logo)) return byKey.get(logo)!;
  const n = ` ${name.toLowerCase().replace(/[^a-z0-9 ]+/g, " ")} `;
  for (const { m, l } of words) if (n.includes(` ${m} `) || (m.length > 3 && n.includes(m))) return l;
  return null;
}

/** e.g. "USDT (TRC20)" → "USDT (TRC20)" shown under "Tether". */
export function subLabel(name: string, def: { label: string }) {
  const paren = name.match(/\(([^)]+)\)/);
  const base = name.replace(/\([^)]*\)/, "").trim();
  const extra = base.toLowerCase() !== def.label.toLowerCase() && base.length <= 14 ? base.toUpperCase() : "";
  return [extra, paren ? `(${paren[1]})` : ""].filter(Boolean).join(" ");
}
