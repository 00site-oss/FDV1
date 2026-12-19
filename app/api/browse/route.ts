import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { route, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { hostOf, sameSite } from "@/lib/url";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 3_000_000;
const MAX_HOPS = 5;

function privateIp(ip: string): boolean {
  if (ip.includes(":")) {
    const l = ip.toLowerCase();
    if (l === "::1" || l === "::" || l.startsWith("fe80") || l.startsWith("fc") || l.startsWith("fd")) return true;
    const m = l.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return m ? privateIp(m[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

async function assertPublic(u: URL) {
  const host = u.hostname.replace(/^\[|\]$/g, "");
  let addrs: { address: string }[];
  try {
    addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  } catch {
    throw new HttpError(502, "Couldn't find that website.");
  }
  if (!addrs.length || addrs.some((a) => privateIp(a.address)))
    throw new HttpError(403, "This address can't be opened here.");
}

const esc = (s: string) => s.replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, "");

/** Runs inside the framed page: reports its URL and sends link clicks to the app instead of navigating. */
const injected = (finalUrl: string) => `<base href="${finalUrl.replace(/"/g, "&quot;")}"><script>(function(){
var CUR=${esc(JSON.stringify(finalUrl))};
function send(m){try{parent.postMessage(m,"*")}catch(e){}}
send({fd:1,type:"loaded",url:CUR});
document.addEventListener("click",function(e){
  var a=e.target&&e.target.closest&&e.target.closest("a[href]");
  if(!a||e.defaultPrevented)return;
  var h=a.getAttribute("href")||"";
  if(h.charAt(0)==="#"||/^(javascript|mailto|tel):/i.test(h))return;
  e.preventDefault();send({fd:1,type:"nav",url:a.href});
},true);
document.addEventListener("submit",function(e){
  var f=e.target;if(!f||(f.method||"get").toLowerCase()!=="get")return;
  e.preventDefault();
  var u=new URL(f.action||CUR);
  new FormData(f).forEach(function(v,k){if(typeof v==="string")u.searchParams.set(k,v)});
  send({fd:1,type:"nav",url:u.href});
},true);
})();</script>`;

/**
 * Opens the task's website inside the app. Locked down:
 *  - signed-in user with an active offer, and only the website that task is about
 *  - http(s) only, public IPs only (checked on every redirect hop)
 *  - the page is served sandboxed (opaque origin), so it can't touch this site's cookies
 */
export const GET = route(async (req, _ctx, user) => {
  const sp = new URL(req.url).searchParams;
  const offerId = Number(sp.get("offer"));
  const raw = sp.get("url") ?? "";
  if (!Number.isInteger(offerId) || offerId <= 0) throw new HttpError(400, "Bad request.");
  await expireStale();
  const o = await one(
    `SELECT q.start_url FROM offers o JOIN quizzes q ON q.id = o.quiz_id
     WHERE o.id = $1 AND o.user_id = $2 AND o.status = 'in_progress' AND o.searched_at IS NOT NULL`,
    [offerId, user.id]
  );
  if (!o) throw new HttpError(403, "Start the task and search first.");
  const allowed = hostOf(o.start_url)!;

  let u: URL;
  try { u = new URL(raw); } catch { throw new HttpError(400, "Bad address."); }

  let res: Response | null = null;
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new HttpError(400, "Only web pages can be opened.");
    if (!sameSite(u.hostname, allowed)) throw new HttpError(403, "Links to other websites are disabled in this task.");
    await assertPublic(u);
    try {
      res = await fetch(u, {
        redirect: "manual",
        signal: AbortSignal.timeout(12_000),
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; FlyDollarTaskBrowser/1.0)",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "en",
        },
      });
    } catch {
      throw new HttpError(502, "That website didn't respond.");
    }
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      u = new URL(loc, u);
      continue;
    }
    break;
  }
  if (!res || (res.status >= 300 && res.status < 400)) throw new HttpError(502, "Too many redirects.");

  const type = res.headers.get("content-type") ?? "";
  if (!/text\/html|application\/xhtml/i.test(type)) throw new HttpError(415, "Only web pages can be opened here.");

  const buf = Buffer.from(await res.arrayBuffer().catch(() => new ArrayBuffer(0)));
  if (buf.length > MAX_BYTES) throw new HttpError(413, "This page is too large to open here.");
  let html = buf.toString("utf8");
  const tag = injected(u.href);
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + tag) : tag + html;

  return new Response(html, {
    status: res.status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": "sandbox allow-scripts allow-forms",
      "referrer-policy": "no-referrer",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
});
