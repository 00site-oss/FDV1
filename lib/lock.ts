import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// For things that must not be readable in the database: payout keys and game card PINs.
const secret = () => createHash("sha256").update(`crypto-payouts:${process.env.SESSION_SECRET ?? ""}`).digest();
export function lock(text: string): string {
  if (!text) return "";
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", secret(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function unlock(text: string): string {
  if (!text) return "";
  try {
    const b = Buffer.from(text, "base64"), d = createDecipheriv("aes-256-gcm", secret(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return ""; // SESSION_SECRET was changed: it has to be entered or made again
  }
}
