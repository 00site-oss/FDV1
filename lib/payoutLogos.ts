/**
 * Logos for cash-out options. An option uses the logo the admin picked, or one matched from its
 * name (e.g. "LTC" → Litecoin), or a link to an image. Files live in public/pay.
 */
export type LogoDef = {
  key: string;
  label: string; // shown next to the icon
  match: string[]; // words in the option name that select this logo (checked longest first)
  icon?: string; // file in /pay
  kind?: "icon" | "coin" | "multi" | "payeer" | "perfectmoney" | "text" | "flycredits";
  color?: string; // icon colour for one-colour brand icons (chosen to show on the dark site)
};

export const LOGOS: LogoDef[] = [
  { key: "flycredits", label: "BNDBUX Credits", match: ["bndbux credits", "flydollar credits", "fly credits", "game credits"], kind: "flycredits" },
  { key: "crypto", label: "Crypto", match: ["crypto", "cryptocurrency", "altcoins", "coins"], kind: "multi" },
  { key: "usdt", label: "Tether", match: ["usdt", "tether"], icon: "usdt" },
  { key: "usdc", label: "USD Coin", match: ["usdc", "usd coin"], icon: "usdc" },
  { key: "bch", label: "Bitcoin Cash", match: ["bitcoin cash", "bch"], icon: "bch" },
  { key: "btc", label: "Bitcoin", match: ["bitcoin", "btc"], icon: "btc" },
  { key: "eth", label: "ethereum", match: ["ethereum", "eth"], icon: "eth" },
  { key: "ltc", label: "Litecoin", match: ["litecoin", "ltc"], icon: "ltc" },
  { key: "doge", label: "Dogecoin", match: ["dogecoin", "doge"], icon: "doge", kind: "coin" },
  { key: "sol", label: "Solana", match: ["solana", "sol"], icon: "sol" },
  { key: "trx", label: "TRON", match: ["tron", "trx"], icon: "trx" },
  { key: "bnb", label: "BNB", match: ["bnb", "binance coin", "bsc"], icon: "bnb" },
  { key: "matic", label: "Polygon", match: ["polygon", "matic", "pol"], icon: "matic" },
  { key: "xrp", label: "XRP", match: ["xrp", "ripple"], icon: "xrp" },
  { key: "ada", label: "Cardano", match: ["cardano", "ada"], icon: "ada" },
  { key: "dash", label: "Dash", match: ["dash"], icon: "dash" },
  { key: "xmr", label: "Monero", match: ["monero", "xmr"], icon: "xmr" },
  { key: "dai", label: "DAI", match: ["dai"], icon: "dai" },
  { key: "paypal", label: "PayPal", match: ["paypal"], icon: "paypal", color: "#4d8bff" },
  { key: "payeer", label: "Payeer", match: ["payeer"], kind: "payeer" },
  { key: "perfectmoney", label: "Perfect Money", match: ["perfect money", "perfectmoney", "pm"], kind: "perfectmoney" },
  { key: "amazon", label: "Amazon", match: ["amazon"], icon: "amazon" },
  { key: "binance", label: "Binance Pay", match: ["binance"], icon: "binance", color: "#f0b90b" },
  { key: "venmo", label: "Venmo", match: ["venmo"], icon: "venmo", color: "#3aa6ff" },
  { key: "cashapp", label: "Cash App", match: ["cash app", "cashapp"], icon: "cashapp", color: "#00c244" },
  { key: "zelle", label: "Zelle", match: ["zelle"], icon: "zelle", color: "#a66bff" },
  { key: "googlepay", label: "Google Pay", match: ["google pay", "gpay"], icon: "googlepay", color: "#7fa8ff" },
  { key: "googleplay", label: "Google Play", match: ["google play"], icon: "googleplay", color: "#DCE5FB" },
  { key: "applepay", label: "Apple Pay", match: ["apple pay"], icon: "applepay", color: "#DCE5FB" },
  { key: "steam", label: "Steam", match: ["steam"], icon: "steam", color: "#DCE5FB" },
  { key: "visa", label: "Visa", match: ["visa"], icon: "visa", color: "#8fa0ff" },
  { key: "mastercard", label: "Mastercard", match: ["mastercard"], icon: "mastercard", color: "#ff5f5f" },
  { key: "payoneer", label: "Payoneer", match: ["payoneer"], icon: "payoneer", color: "#ff7a3d" },
  { key: "wise", label: "Wise", match: ["wise", "transferwise"], icon: "wise", color: "#9fe870" },
  { key: "revolut", label: "Revolut", match: ["revolut"], icon: "revolut", color: "#DCE5FB" },
  { key: "webmoney", label: "WebMoney", match: ["webmoney"], icon: "webmoney", color: "#4aa3ff" },
  { key: "playstation", label: "PlayStation", match: ["playstation", "psn"], icon: "playstation", color: "#3d9bff" },
  { key: "roblox", label: "Roblox", match: ["roblox", "robux"], icon: "roblox", color: "#DCE5FB" },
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
  // the logo already says the name, so "Amazon GBP" only adds "GBP"
  const base = name.replace(/\([^)]*\)/, "").replace(new RegExp(`^${def.label}\\s+(?=\\S)`, "i"), "").trim();
  const extra = base.toLowerCase() !== def.label.toLowerCase() && base.length <= 14 ? base.toUpperCase() : "";
  return [extra, paren ? `(${paren[1]})` : ""].filter(Boolean).join(" ");
}
