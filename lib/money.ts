/** Currencies a gift card can be in. */
export const CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK", "PLN", "INR", "BRL", "MXN", "TRY", "ZAR", "AED", "SGD", "PHP", "JPY"] as const;

/** 500, "GBP" → "£5.00" */
export const money = (cents: number, currency = "USD") =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency });
/** 100, "GBP" → "£1" */
export const moneyShort = (cents: number, currency = "USD") => money(cents, currency).replace(/\.00$/, "");
