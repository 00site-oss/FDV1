/** Currencies a gift card can be in. */
export const CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK", "PLN", "INR", "BRL", "MXN", "TRY", "ZAR", "AED", "SGD", "PHP", "JPY"] as const;

/** 500, "GBP" → "£5.00" */
export const money = (cents: number, currency = "USD") =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency });
/** Points in the member's own currency. A balance is rounded down (never shown higher than it is), a price to the nearest. */
export function pointsMoney(points: number, fx: { currency: string; rate: number }, price = false) {
  const look = (currencyDisplay: "symbol" | "narrowSymbol") => new Intl.NumberFormat("en-US", { style: "currency", currency: fx.currency, currencyDisplay });
  let f = look("narrowSymbol");
  if (fx.currency !== "USD" && f.format(0).startsWith("$")) f = look("symbol"); // CA$, A$, MX$: not to be taken for US dollars
  const unit = 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2);
  const v = (points / 1000) * fx.rate * unit;
  return f.format((price ? Math.round(v) : Math.floor(v + 1e-6)) / unit);
}
/** 100, "GBP" → "£1" */
export const moneyShort = (cents: number, currency = "USD") => money(cents, currency).replace(/\.00$/, "");
