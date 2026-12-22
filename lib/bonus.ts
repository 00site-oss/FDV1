export const BONUS_MAX_WRONG_PER_HOUR = 10;
export const normCode = (v: unknown) => String(v ?? "").trim().toUpperCase().replace(/\s+/g, "");
export const CODE_RE = /^[A-Z0-9_-]{3,32}$/;
