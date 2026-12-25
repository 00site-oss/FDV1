import { createHash } from "node:crypto";

const sha = (b: Buffer) => createHash("sha256").update(b).digest();
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B32 = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";

function base58(a: string): boolean {
  let n = BigInt(0);
  for (const c of a) {
    const i = B58.indexOf(c);
    if (i < 0) return false;
    n = n * BigInt(58) + BigInt(i);
  }
  const hex = n.toString(16);
  if (hex.length > 50) return false;
  const b = Buffer.from(hex.padStart(50, "0"), "hex"); // version, 20 bytes, checksum
  return (b[0] === 0x30 || b[0] === 0x32) && sha(sha(b.subarray(0, 21))).subarray(0, 4).equals(b.subarray(21));
}

function bech32(a: string): boolean {
  if (a !== a.toLowerCase() && a !== a.toUpperCase()) return false;
  const data = [...a.toLowerCase().slice(4)].map((c) => B32.indexOf(c));
  if (data.includes(-1) || data.length < 14) return false;
  const hrp = [..."ltc"].map((c) => c.charCodeAt(0));
  let chk = 1;
  for (const v of [...hrp.map((c) => c >> 5), 0, ...hrp.map((c) => c & 31), ...data]) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3].forEach((g, i) => { if ((top >> i) & 1) chk ^= g; });
  }
  const version = data[0], bytes = Math.floor(((data.length - 7) * 5) / 8);
  if (version === 0) return chk === 1 && (bytes === 20 || bytes === 32);
  return version === 1 && chk === 0x2bc830a3 && bytes === 32;
}

/** A Litecoin address with a correct checksum (L…, M… or ltc1…). Old "3…" ones look the same as Bitcoin's, so they are refused. */
export const isLtcAddress = (a: string) => (/^ltc1/i.test(a) ? a.length <= 90 && bech32(a) : /^[LM]/.test(a) && a.length <= 35 && base58(a));
