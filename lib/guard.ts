import { one, query } from "./db";

/**
 * Automatic account checks at sign-up and login.
 * - VPN, proxy or Tor → the account is suspended.
 * - Another member already uses the same home internet connection → the newer account is suspended.
 * - Same connection, but one that strangers can share (mobile data, offices, Apple Private Relay, many
 *   homes behind one address, or the type isn't known) → only flagged for the admin to review.
 * Accounts the admin has cleared (`trusted`) are skipped. IP details come from proxycheck.io (key in Admin → Users).
 */

const KEEP_DAYS = 90; // how long connections are remembered
const CROWD = 30; // more devices than this on one address: an internet provider sharing it between homes
const RELAY_ASN = new Set(["AS36183", "AS13335", "AS54113"]); // Akamai, Cloudflare, Fastly: exits of Apple Private Relay

export const SUSPENDED = "Your account is suspended. Write to Support if you think that's a mistake.";

type Verdict = { vpn: boolean; kind: string }; // kind: residential | crowd | wireless | business | hosting | relay | '' (unknown)

function clientIp(req: Request): string {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "").trim().toLowerCase();
  return ip.replace(/^::ffff:(?=\d+\.)/, "");
}

/** What identifies one connection: the whole IPv4 address, or the first half (/64) of an IPv6 one. '' = local or invalid. */
export function networkOf(ip: string): string {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    const [a, b, c, d] = ip.split(".").map(Number);
    if ([a, b, c, d].some((n) => n > 255)) return "";
    const local = a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128);
    return local ? "" : [a, b, c, d].join(".");
  }
  if (!/^[0-9a-f:]+$/.test(ip) || !ip.includes(":")) return "";
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const all = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  if (all.length !== 8 || !/^[23]/.test(all[0].padStart(4, "0"))) return ""; // only public addresses
  return all.slice(0, 4).map((x) => parseInt(x || "0", 16).toString(16)).join(":") + "::/64";
}

/** The connection a request comes from ('' = unknown). */
export const requestNetwork = (req: Request) => networkOf(clientIp(req));

/** Asks proxycheck.io about an address. Returns null when it can't answer; the outcome is shown in the admin panel. */
async function lookup(ip: string, network: string): Promise<Verdict | null> {
  const known = await one<Verdict>("SELECT vpn, kind FROM ip_checks WHERE network = $1 AND checked_at > now() - interval '1 day'", [network]);
  if (known) return known;
  const key = (await one("SELECT vpn_key FROM guard_settings WHERE id = 1"))?.vpn_key ?? "";
  let verdict: Verdict | null = null;
  let status = "ok";
  try {
    const base = process.env.PROXYCHECK_URL || "https://proxycheck.io/v3";
    const res = await fetch(`${base}/${encodeURIComponent(ip)}?tag=0${key ? `&key=${encodeURIComponent(key)}` : ""}`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    const d = await res.json();
    // the answer is filed under the address, which may be written differently than ours (IPv6)
    const r = d?.[ip] ?? Object.values(d ?? {}).find((x: any) => x?.detections);
    if (!r?.detections) status = String(d?.message || d?.status || `no answer (${res.status})`).slice(0, 200);
    else {
      const x = r.detections;
      const relay = RELAY_ASN.has(String(r.network?.asn ?? "").toUpperCase());
      const type = String(r.network?.type ?? "").toLowerCase();
      verdict = {
        vpn: !relay && [x.vpn, x.proxy, x.tor, x.anonymous].includes(true),
        kind: relay ? "relay" : type === "residential" && Number(r.device_estimate?.address) > CROWD ? "crowd" : ["residential", "wireless", "business", "hosting"].includes(type) ? type : "",
      };
    }
  } catch {
    status = "the service didn't answer in time";
  }
  await query("UPDATE guard_settings SET last_status = $1, last_at = now() WHERE id = 1", [status]);
  if (verdict)
    await query(
      `INSERT INTO ip_checks (network, vpn, kind) VALUES ($1,$2,$3)
       ON CONFLICT (network) DO UPDATE SET vpn = $2, kind = $3, checked_at = now()`,
      [network, verdict.vpn, verdict.kind]
    );
  return verdict;
}

/** Remembers which connection a member uses (called on every visit, writes at most once an hour). */
export async function rememberNetwork(userId: number, req: Request): Promise<string> {
  const network = networkOf(clientIp(req));
  if (network)
    await query(
      `INSERT INTO user_networks (user_id, network) VALUES ($1,$2)
       ON CONFLICT (user_id, network) DO UPDATE SET last_at = now() WHERE user_networks.last_at < now() - interval '1 hour'`,
      [userId, network]
    );
  return network;
}

const mark = (id: number, flag: "vpn" | "household", note: string, suspend: boolean) =>
  query(
    `UPDATE users SET flag = $2, flag_note = $3, flagged_at = now(), banned = banned OR $4
     WHERE id = $1 AND NOT banned AND NOT trusted AND role = 'user' AND deleted_at IS NULL`,
    [id, flag, note, suspend]
  );

/** Runs at sign-up and login. Never stops anyone from signing in: a suspended member can still write to Support. */
export async function checkAccount(userId: number, req: Request): Promise<void> {
  try {
    const u = await one("SELECT role, banned, trusted FROM users WHERE id = $1", [userId]);
    if (!u || u.role !== "user") return;
    const network = await rememberNetwork(userId, req);
    if (!network || u.banned || u.trusted) return;
    await query(`DELETE FROM user_networks WHERE last_at < now() - interval '${KEEP_DAYS} days'`);
    await query(`DELETE FROM ip_checks WHERE checked_at < now() - interval '${KEEP_DAYS} days'`);

    const v = await lookup(clientIp(req), network);
    if (v?.vpn) return void (await mark(userId, "vpn", "Used a VPN or proxy", true));

    const others = await query<{ id: number }>(
      `SELECT u.id FROM user_networks n JOIN users u ON u.id = n.user_id
       WHERE n.network = $1 AND u.id <> $2 AND u.role = 'user' AND u.deleted_at IS NULL ORDER BY u.id`,
      [network, userId]
    );
    if (!others.length) return;
    const home = v?.kind === "residential";
    const first = others[0].id;
    if (first < userId)
      await mark(userId, "household", home ? `Same home connection as #${first}` : `Same connection as #${first} (${shared(v)})`, home);
    // this is the first account: point the admin to the newer ones, they are checked themselves when they log in
    else for (const o of others) await query("UPDATE users SET flag = 'household', flag_note = $2, flagged_at = now() WHERE id = $1 AND flag = '' AND NOT banned AND NOT trusted", [o.id, `Same connection as #${userId}`]);
  } catch (e) {
    console.error("account check failed", e);
  }
}

const shared = (v: Verdict | null) =>
  ({ wireless: "mobile data", crowd: "address shared by many homes", business: "office or public network", hosting: "server network", relay: "private relay" })[v?.kind ?? ""] ?? "type of connection unknown";
