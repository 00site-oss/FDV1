import { HttpError } from "./api";
import { LOGOS } from "./payoutLogos";

/** '' (match from name), a known logo key, or an https image link. */
export function checkLogo(v: unknown): string {
  const s = String(v ?? "").trim().slice(0, 500);
  if (!s || /^https:\/\/\S+$/.test(s) || LOGOS.some((l) => l.key === s)) return s;
  throw new HttpError(400, "Logo must be one from the list or an image link starting with https://");
}
