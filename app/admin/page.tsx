"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import OfferwallCard from "@/components/OfferwallCard";
import Flag, { countryName } from "@/components/Flag";
import { COUNTRY_CODES } from "@/lib/countryCodes";
import PayoutBadge from "@/components/PayoutBadge";
import { LOGOS } from "@/lib/payoutLogos";
import { Bubbles, type SupportMsg } from "@/components/chat/SupportPanel";
import { timeAgo } from "@/lib/format";

/* ---------- types ---------- */

type Wall = {
  id: number; slug: string; name: string; category: "offers" | "surveys"; description: string; enabled: boolean; sort: number; logo: string; logo_dark: boolean | null; is_new: boolean;
  app_id: string; secret: string; iframe_url: string; iframe_sig_algo: string; iframe_sig_template: string;
  p_user: string; p_txn: string; p_amount: string; p_usd: string; p_status: string; p_offer: string; reversal_values: string;
  hash_param: string; hash_algo: string; hash_template: string; allowed_ips: string; multiplier: string; max_points_per_usd: string; ok_response: string; postback_query: string;
  stats: { credits: number; reversals: number; net_points: number; revenue_usd: number } | null;
};
type Withdrawal = { id: number; method_name: string; points: number; usd_cents: number; account: string; status: string; note: string | null; created_at: string; email: string; name: string | null; credits: number; code: string | null };
type BCode = { id: number; code: string; points: number; reward: "points" | "credits"; max_uses: number; expires_at: string | null; enabled: boolean; created_at: string; uses: number; points_given: number };
type Method = { id: number; name: string; description: string; field_label: string; min_points: number; enabled: boolean; logo: string; kind: "payout" | "credits"; points_per_credit: number };
type AUser = { id: number; email: string; name: string | null; created_at: string; banned: boolean; chat_muted: boolean; country: string; chat_role: string; chat_can_delete: boolean; balance: number; earned: number; offers: number; paid_points: number };
type Conv = { id: number; wall: string; txn_id: string; kind: string; points: number; usd: number | null; offer_name: string | null; reversed: boolean; ip: string | null; created_at: string; email: string };
type Log = { id: number; slug: string; ip: string | null; query: string; ok: boolean; result: string; created_at: string; retried_at: string | null };

const TABS = ["offerwalls", "cash-outs", "support", "payout options", "bonus codes", "game", "users", "conversions", "postback log"] as const;
type Thread = { user_id: number; email: string; name: string | null; banned: boolean; body: string; created_at: string; from_staff: boolean; waiting: boolean };
type Tab = (typeof TABS)[number];
type Act = (fn: () => Promise<string | void>) => Promise<void>;

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const input = "w-full border border-field bg-deep px-3 py-2 text-[16px] md:text-[14px] text-ink outline-none focus:border-mint";
const btn = "fd-btn px-5 py-2 text-[14px] disabled:opacity-50";
const btn2 = "rounded-[3px] border border-gray-300 px-3.5 py-1.5 text-[13px] font-medium text-gray-800 transition-colors hover:border-mint hover:text-mint";
const card = "bg-panel-dark p-4";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("offerwalls");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [tick, setTick] = useState(0);
  const [pending, setPending] = useState(0);
  const [waiting, setWaiting] = useState(0); // support conversations without an answer

  const act: Act = useCallback(async (fn) => {
    setMsg(null);
    try {
      const t = await fn();
      if (t) setMsg({ ok: true, text: t });
      setTick((x) => x + 1);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    api<{ withdrawals: Withdrawal[] }>("/api/admin/withdrawals")
      .then((d) => setPending(d.withdrawals.filter((w) => w.status === "pending").length))
      .catch(() => {});
    const count = () => api<{ threads: Thread[] }>("/api/admin/support").then((d) => setWaiting(d.threads.filter((t) => t.waiting).length)).catch(() => {});
    count();
    const t = setInterval(count, 30000);
    return () => clearInterval(t);
  }, [tick]);

  return (
    <AppShell admin title="Admin" subtitle="Offerwalls, cash-outs, support and users.">
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setMsg(null); }}
            aria-pressed={tab === t}
            className={`border-b-[3px] py-2.5 text-[14px] font-medium first-letter:uppercase ${tab === t ? "border-brand-500 text-ink" : "border-transparent text-gray-600 hover:text-mint"}`}
          >
            {t}
            {t === "cash-outs" && pending > 0 && <span className="ml-2 bg-brand-600 px-1.5 text-[13px] text-white">{pending}</span>}
            {t === "support" && waiting > 0 && <span className="ml-2 bg-brand-600 px-1.5 text-[13px] text-white">{waiting}</span>}
          </button>
        ))}
      </div>
      {msg && (
        <p className={`mb-4 px-4 py-3 text-[14px] ${msg.ok ? "bg-pine text-mint" : "bg-red-500/15 text-red-300"}`}>{msg.text}</p>
      )}
      {tab === "offerwalls" && <Offerwalls act={act} tick={tick} />}
      {tab === "cash-outs" && <CashOuts act={act} tick={tick} />}
      {tab === "support" && <Support act={act} tick={tick} />}
      {tab === "payout options" && <Methods act={act} tick={tick} />}
      {tab === "bonus codes" && <BonusCodes act={act} tick={tick} />}
      {tab === "game" && <GameAdmin act={act} tick={tick} />}
      {tab === "users" && <Users act={act} tick={tick} />}
      {tab === "conversions" && <Conversions tick={tick} />}
      {tab === "postback log" && <PostbackLog act={act} tick={tick} />}
    </AppShell>
  );
}

/* ---------- offerwalls ---------- */

function Offerwalls({ act, tick }: { act: Act; tick: number }) {
  const [walls, setWalls] = useState<Wall[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [name, setName] = useState("");
  useEffect(() => { api<{ offerwalls: Wall[] }>("/api/admin/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => {}); }, [tick]);
  if (!walls) return <p className="text-[14px] text-gray-500">Loading…</p>;

  return (
    <div className="space-y-3">
      {walls.map((w) => (
        <div key={w.id} className={card}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-ink">
                {w.name} <span className="text-[13px] font-normal text-gray-500">/{w.slug} · {w.category}</span>
              </p>
              <p className="text-[13px] text-gray-500">
                {w.stats ? `${w.stats.credits} completed · ${w.stats.reversals} reversed · ${Math.round(w.stats.net_points).toLocaleString()} pts paid out · $${w.stats.revenue_usd.toFixed(2)} revenue` : "No conversions yet"}
                {!w.app_id && " · needs app id"}
              </p>
              {(w.hash_algo !== "none" || w.iframe_sig_algo !== "none") && !w.secret && (
                <p className="mt-1 inline-block rounded bg-red-600/20 px-2 py-0.5 text-[13px] font-bold text-red-400">
                  Secret missing: postbacks from this network are refused. Open Settings and paste its secret key.
                </p>
              )}
            </div>
            <label className="flex items-center gap-2 text-[14px] font-semibold">
              <input
                type="checkbox"
                checked={w.enabled}
                onChange={(e) => act(async () => {
                  const r = await api<{ warning?: string }>(`/api/admin/offerwalls/${w.id}`, { method: "PATCH", body: { enabled: e.target.checked } });
                  return r.warning ?? (e.target.checked ? `${w.name} is live.` : `${w.name} switched off.`);
                })}
              />
              {w.enabled ? <span className="text-emerald-400">Live</span> : <span className="text-gray-500">Off</span>}
            </label>
            <button className={btn2} onClick={() => setOpen(open === w.id ? null : w.id)}>{open === w.id ? "Close" : "Settings"}</button>
          </div>
          {open === w.id && <WallForm w={w} act={act} />}
        </div>
      ))}

      <div className={card}>
        <p className="text-[15px] font-bold text-ink">Add another offerwall</p>
        <p className="mt-1 text-[13px] text-gray-500">Creates a switched-off wall. Fill in its settings from the network&apos;s integration page, then switch it on.</p>
        <div className="mt-3 flex gap-2">
          <input className={input} placeholder="Name, e.g. BitLabs" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <button className={btn} disabled={!name.trim()} onClick={() => act(async () => {
            const r = await api<{ id: number; slug: string }>("/api/admin/offerwalls", { body: { name } });
            setName("");
            setOpen(r.id);
            return `Added. Its postback address is /api/postback/${r.slug}.`;
          })}>Add</button>
        </div>
      </div>
    </div>
  );
}

const ALGOS = ["none", "md5", "sha1", "sha256", "hmac-sha1", "hmac-sha256"];

function WallForm({ w, act }: { w: Wall; act: Act }) {
  const [f, setF] = useState<Wall>(w);
  const [show, setShow] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const postback = `${origin}/api/postback/${w.slug}${f.postback_query ? `?${f.postback_query}` : ""}`;
  const set = (k: keyof Wall) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }));
  const field = (k: keyof Wall, label: string, help?: string, type = "text") => (
    <label className="block text-[13px] font-semibold text-gray-700">
      {label}
      <input className={`${input} mt-1 font-normal`} type={type} value={String(f[k] ?? "")} onChange={set(k)} />
      {help && <span className="mt-0.5 block font-normal text-gray-500">{help}</span>}
    </label>
  );
  const algo = (k: "hash_algo" | "iframe_sig_algo", label: string) => (
    <label className="block text-[13px] font-semibold text-gray-700">
      {label}
      <select className={`${input} mt-1 font-normal`} value={f[k]} onChange={set(k)}>
        {ALGOS.map((a) => <option key={a} value={a}>{a}</option>)}
      </select>
    </label>
  );

  const save = () => act(async () => {
    const body: Record<string, unknown> = {};
    for (const k of Object.keys(f) as (keyof Wall)[]) if (!["id", "slug", "stats"].includes(k) && f[k] !== w[k]) body[k] = f[k];
    if (!Object.keys(body).length) return "Nothing changed.";
    const r = await api<{ warning?: string }>(`/api/admin/offerwalls/${w.id}`, { method: "PATCH", body });
    return r.warning ?? "Saved.";
  });

  return (
    <div className="mt-4 space-y-5 border-t border-gray-200 pt-4">
      <div className="bg-deep p-4 text-[13px]">
        <p className="font-semibold text-gray-700">Postback URL — paste this in the {w.name} dashboard:</p>
        <div className="mt-1 flex gap-2">
          <code className="flex-1 break-all rounded bg-panel-dark p-2 text-[13px] text-ink">{postback}</code>
          <button className={btn2} onClick={() => navigator.clipboard?.writeText(postback)}>Copy</button>
        </div>
        <p className="mt-2 text-gray-600">
          Set the network&apos;s currency to <b>1,000 points per $1</b> so the amount it sends is already in your points (then keep the multiplier at 1).
        </p>
      </div>

      <Group title="Basics">
        {field("name", "Name")}
        <label className="block text-[13px] font-semibold text-gray-700">
          Category
          <select className={`${input} mt-1 font-normal`} value={f.category} onChange={set("category")}>
            <option value="offers">Offers</option>
            <option value="surveys">Surveys</option>
          </select>
        </label>
        {field("description", "Short description (shown to users)")}
        {field("sort", "Order", "Lower shows first", "number")}
      </Group>

      <Group title="Card on the Earn page">
        <div className="space-y-3">
          {field("logo", "Logo image link", "An https:// link to the network's logo (PNG or SVG with a transparent background). Empty shows the name.")}
          <label className="flex items-center gap-2 text-[14px] font-semibold text-gray-700">
            <input type="checkbox" checked={!!f.is_new} onChange={(e) => setF((x) => ({ ...x, is_new: e.target.checked }))} />
            Show the NEW tag
          </label>
          <label className="flex items-center gap-2 text-[14px] font-semibold text-gray-700">
            <input type="checkbox" checked={!!f.logo_dark} onChange={(e) => setF((x) => ({ ...x, logo_dark: e.target.checked }))} />
            The logo has black or dark text (show it light)
          </label>
        </div>
        <div>
          <p className="mb-1 text-[13px] font-semibold text-gray-700">Preview</p>
          <OfferwallCard w={f} />
        </div>
      </Group>

      <Group title="Keys from the network">
        {field("app_id", "App / placement id", "TimeWall: your site's oid. CPX: your app_id.")}
        <label className="block text-[13px] font-semibold text-gray-700">
          Secret key
          <div className="mt-1 flex gap-2">
            <input className={`${input} font-normal`} type={show ? "text" : "password"} value={f.secret} onChange={set("secret")} autoComplete="off" />
            <button type="button" className={btn2} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
          <span className="mt-0.5 block font-normal text-gray-500">TimeWall: postback secret key. CPX: secure hash.</span>
        </label>
      </Group>

      <Group title="Wall link (what users open)">
        <div className="sm:col-span-2">{field("iframe_url", "Link", "Use {user_id}, {app_id}, {username}, {email} and {sig}.")}</div>
        {algo("iframe_sig_algo", "{sig} hash type")}
        {field("iframe_sig_template", "{sig} is made from", "e.g. {user_id}-{secret}")}
      </Group>

      <Group title="Postback (how the network tells us a user earned)">
        {field("p_user", "User id parameter")}
        {field("p_txn", "Transaction id parameter")}
        {field("p_amount", "Points parameter", "The reward in your points")}
        {field("p_usd", "Revenue (USD) parameter", "Optional, for your stats")}
        {field("p_status", "Status parameter", "Optional")}
        {field("reversal_values", "Status values that mean reversed", "Comma separated. Negative amounts are always reversals.")}
        {field("p_offer", "Offer name parameter", "Optional")}
        {field("multiplier", "Multiplier", "Points × this. Keep 1 if the network already pays in your points.", "number")}
        {field("max_points_per_usd", "Points-per-$ check", "Refuse postbacks paying more points than revenue × this. 0 = off. Use 1000 when the signature doesn't cover the points (TimeWall).", "number")}
        {field("hash_param", "Signature parameter")}
        {algo("hash_algo", "Signature hash type")}
        <div className="sm:col-span-2">{field("hash_template", "Signature is made from", "Parameter names in {braces} plus {secret}, e.g. {trans_id}-{secret}")}</div>
        {field("allowed_ips", "Allowed IPs (optional)", "Comma separated. Leave empty to allow any IP.")}
        {field("ok_response", "Reply on success", "Text the network expects back")}
        <div className="sm:col-span-2">{field("postback_query", "Postback parameters (for the URL above)", "The part after ? with the network's macros")}</div>
      </Group>

      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={save}>Save settings</button>
        <button
          className="rounded-[3px] border border-red-400/60 px-5 py-2 text-[14px] font-medium text-red-300 hover:bg-red-500/15"
          onClick={() => confirm(`Delete ${w.name}? This can't be undone.`) && act(async () => { await api(`/api/admin/offerwalls/${w.id}`, { method: "DELETE" }); return "Deleted."; })}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[14px] text-[15px] font-bold text-ink">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/* ---------- cash-outs ---------- */

function CashOuts({ act, tick }: { act: Act; tick: number }) {
  const [rows, setRows] = useState<Withdrawal[] | null>(null);
  useEffect(() => { api<{ withdrawals: Withdrawal[] }>("/api/admin/withdrawals").then((d) => setRows(d.withdrawals)).catch(() => {}); }, [tick]);
  if (!rows) return <p className="text-[14px] text-gray-500">Loading…</p>;
  if (!rows.length) return <p className="text-[14px] text-gray-500">No cash-out requests yet.</p>;
  const handle = (w: Withdrawal, status: "paid" | "rejected") => {
    const note = prompt(
      status === "paid"
        ? w.credits > 0 ? "Approve: a FlyDollar Credits code is made for the user. Optional note:" : "Optional note for the user (e.g. transaction id):"
        : "Reason for rejecting (the user sees this; points go back to them):"
    );
    if (note === null) return;
    act(async () => {
      const r = await api<{ code?: string }>(`/api/admin/withdrawals/${w.id}`, { method: "PATCH", body: { status, note } });
      if (r.code) return `#${w.id} approved. Code ${r.code} is ready for the user to redeem.`;
      return status === "paid" ? `#${w.id} marked as paid.` : `#${w.id} rejected — ${w.points.toLocaleString()} points returned.`;
    });
  };
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-gray-500">
        Send the payment yourself, then mark it paid. Rejecting gives the points back. For FlyDollar Credits requests there&apos;s nothing to send:
        marking it paid makes a one-time code that only that user can redeem from their Cash Out page.
      </p>
      {rows.map((w) => (
        <div key={w.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <div className="min-w-0 flex-1 text-[14px]">
            <p className="font-bold text-ink">
              #{w.id} · {w.method_name} · {w.credits > 0 ? <span className="text-amber-300">{w.credits.toLocaleString()} credit{w.credits === 1 ? "" : "s"}</span> : usd(w.usd_cents)}{" "}
              <span className="font-normal text-gray-500">({w.points.toLocaleString()} pts)</span>
            </p>
            <p className="text-gray-600">
              {w.name ? `${w.name} · ` : ""}{w.email}
              {w.credits > 0 ? (w.code ? <> → code <span className="font-mono text-amber-200">{w.code}</span></> : " → code made when you mark it paid") : <> → <span className="font-mono">{w.account}</span></>}
            </p>
            <p className="text-[13px] text-gray-500">{new Date(w.created_at).toLocaleString()}{w.note ? ` · ${w.note}` : ""}</p>
          </div>
          {w.status === "pending" ? (
            <div className="flex gap-2">
              <button className="fd-btn px-4 py-1.5 text-[13px]" onClick={() => handle(w, "paid")}>Mark paid</button>
              <button className="rounded-[3px] border border-red-400/60 px-4 py-1.5 text-[13px] font-medium text-red-300 hover:bg-red-500/15" onClick={() => handle(w, "rejected")}>Reject</button>
            </div>
          ) : (
            <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${w.status === "paid" ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>{w.status}</span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------- bonus codes ---------- */

/** Members' support conversations: pick one on the left, answer on the right. */
function Support({ act, tick }: { act: Act; tick: number }) {
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [who, setWho] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<SupportMsg[]>([]);
  const [text, setText] = useState("");

  useEffect(() => {
    let live = true;
    const load = () => {
      api<{ threads: Thread[] }>("/api/admin/support").then((d) => live && setThreads(d.threads)).catch(() => {});
      if (who) api<{ messages: SupportMsg[] }>(`/api/admin/support/${who}`).then((d) => live && setMsgs(d.messages)).catch(() => {});
    };
    load();
    const t = setInterval(load, 10000);
    return () => { live = false; clearInterval(t); };
  }, [who, tick]);

  if (!threads) return <p className="text-gray-500">Loading…</p>;
  if (!threads.length) return <p className="text-gray-500">No support messages yet. Members write from the Support side of the chat panel.</p>;
  const t = threads.find((x) => x.user_id === who);
  return (
    <div className="grid gap-3 md:grid-cols-[280px_minmax(0,1fr)]">
      <ul className="max-h-[560px] divide-y divide-line overflow-y-auto bg-panel-dark">
        {threads.map((x) => (
          <li key={x.user_id}>
            <button type="button" aria-pressed={x.user_id === who} onClick={() => { if (x.user_id !== who) { setMsgs([]); setText(""); setWho(x.user_id); } }} className={`block w-full px-3.5 py-2.5 text-left hover:bg-panel-on ${x.user_id === who ? "bg-panel-on" : ""}`}>
              <span className="flex items-center gap-2">
                <b className="min-w-0 flex-1 truncate">{x.name || x.email}</b>
                {x.waiting && <span className="bg-brand-600 px-1.5 text-[13px]">New</span>}
              </span>
              <span className="block truncate text-gray-700">{x.from_staff ? "You: " : ""}{x.body}</span>
              <span className="text-[13px] text-gray-500">{timeAgo(x.created_at)}</span>
            </button>
          </li>
        ))}
      </ul>
      {t ? (
        <div className={card}>
          <p className="text-[15px] font-bold">{t.name || "No name"} <span className="font-normal text-gray-500">{t.email} #{t.user_id}{t.banned && ", banned"}</span></p>
          <div className="max-h-[380px] overflow-y-auto"><Bubbles msgs={msgs} staff name={t.name || t.email} /></div>
          <form className="mt-3 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); act(async () => { await api(`/api/admin/support/${t.user_id}`, { body: { body: text } }); setText(""); return "Reply sent."; }); }}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={3} aria-label="Your reply" placeholder="Your reply" className={input} />
            <button className={btn} disabled={!text.trim()}>Send</button>
          </form>
        </div>
      ) : (
        <p className="p-4 text-gray-700">Pick a conversation to read and answer it.</p>
      )}
    </div>
  );
}

function BonusCodes({ act, tick }: { act: Act; tick: number }) {
  const [rows, setRows] = useState<BCode[] | null>(null);
  const blank = { code: "", points: 100, max_uses: 0, expires_at: "", reward: "points" as "points" | "credits" };
  const [f, setF] = useState(blank);
  useEffect(() => { api<{ codes: BCode[] }>("/api/admin/bonus-codes").then((d) => setRows(d.codes)).catch(() => {}); }, [tick]);
  if (!rows) return <p className="text-[14px] text-gray-500">Loading…</p>;
  const random = () => {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const a = new Uint32Array(8);
    crypto.getRandomValues(a);
    setF((x) => ({ ...x, code: "FLY" + Array.from(a, (n) => abc[n % abc.length]).join("") }));
  };
  const status = (c: BCode) =>
    !c.enabled ? ["Off", "bg-white/10 text-gray-400"]
    : c.expires_at && new Date(c.expires_at) <= new Date() ? ["Expired", "bg-red-500/10 text-red-400"]
    : c.max_uses > 0 && c.uses >= c.max_uses ? ["Used up", "bg-amber-500/10 text-amber-400"]
    : ["Live", "bg-emerald-500/10 text-emerald-400"];
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-gray-500">
        Users type these on the Earn page (Redeem bonus code). Each user can use a code once. Bonus points can be cashed out but
        don&apos;t count toward the 500 points that unlock chat.
      </p>
      <div className={card}>
        <p className="text-[15px] font-bold text-ink">Create a code</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <label className="block text-[13px] font-semibold text-gray-700 sm:col-span-2">
            Code
            <div className="mt-1 flex gap-2">
              <input className={`${input} font-mono uppercase`} placeholder="e.g. WELCOME500" maxLength={32} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
              <button type="button" className={btn2} onClick={random}>Random</button>
            </div>
          </label>
          <label className="block text-[13px] font-semibold text-gray-700">
            Gives
            <select className={`${input} mt-1`} value={f.reward} onChange={(e) => setF({ ...f, reward: e.target.value as "points" | "credits", points: e.target.value === "credits" ? 1 : 100 })}>
              <option value="points">Points</option>
              <option value="credits">FlyDollar Credits (game)</option>
            </select>
          </label>
          <label className="block text-[13px] font-semibold text-gray-700">
            {f.reward === "credits" ? "Credits" : "Points"}
            <input className={`${input} mt-1`} type="number" min={1} value={f.points} onChange={(e) => setF({ ...f, points: Number(e.target.value) })} />
          </label>
          <label className="block text-[13px] font-semibold text-gray-700">
            Max uses (0 = no limit)
            <input className={`${input} mt-1`} type="number" min={0} value={f.max_uses} onChange={(e) => setF({ ...f, max_uses: Number(e.target.value) })} />
          </label>
          <label className="block text-[13px] font-semibold text-gray-700 sm:col-span-2">
            Expires (optional)
            <input className={`${input} mt-1`} type="datetime-local" value={f.expires_at} onChange={(e) => setF({ ...f, expires_at: e.target.value })} />
          </label>
        </div>
        <button className={`${btn} mt-3`} disabled={!f.code.trim()} onClick={() => act(async () => {
          await api("/api/admin/bonus-codes", { body: { ...f, expires_at: f.expires_at ? new Date(f.expires_at).toISOString() : "" } });
          setF(blank);
          return "Code created.";
        })}>Create code</button>
      </div>

      {rows.length === 0 && <p className="text-[14px] text-gray-600">No codes yet.</p>}
      {rows.map((c) => {
        const [label, tone] = status(c);
        return (
          <div key={c.id} className={`${card} flex flex-wrap items-center gap-3`}>
            <code className="bg-deep px-3 py-1.5 font-mono text-[14px] font-bold tracking-wider text-ink">{c.code}</code>
            <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${tone}`}>{label}</span>
            <div className="min-w-0 flex-1 text-[14px] text-gray-500">
              {c.reward === "credits" ? (
                <b className="text-amber-300">{c.points.toLocaleString()} credit{c.points === 1 ? "" : "s"}</b>
              ) : (
                <b className="text-brand-300">{c.points.toLocaleString()} pts</b>
              )}
              {" · "}used {c.uses.toLocaleString()}{c.max_uses > 0 ? ` / ${c.max_uses.toLocaleString()}` : ""} times
              {" · "}{c.points_given.toLocaleString()} {c.reward === "credits" ? "credits" : "pts"} given
              {c.expires_at && <> · expires {new Date(c.expires_at).toLocaleString()}</>}
            </div>
            <button className={btn2} onClick={() => navigator.clipboard?.writeText(c.code)}>Copy</button>
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" checked={c.enabled} onChange={(e) => act(async () => { await api(`/api/admin/bonus-codes/${c.id}`, { method: "PATCH", body: { enabled: e.target.checked } }); })} />
              {c.enabled ? "On" : "Off"}
            </label>
            {c.uses === 0 && (
              <button className={btn2} onClick={() => confirm(`Delete ${c.code}?`) && act(async () => { await api(`/api/admin/bonus-codes/${c.id}`, { method: "DELETE" }); return "Deleted."; })}>Delete</button>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- payout options ---------- */

function Methods({ act, tick }: { act: Act; tick: number }) {
  const [rows, setRows] = useState<Method[] | null>(null);
  const blankM = { name: "", description: "", field_label: "", min_points: 1000, logo: "", kind: "payout" as "payout" | "credits", points_per_credit: 1000 };
  const [f, setF] = useState(blankM);
  useEffect(() => { api<{ methods: Method[] }>("/api/admin/payout-methods").then((d) => setRows(d.methods)).catch(() => {}); }, [tick]);
  if (!rows) return <p className="text-[14px] text-gray-500">Loading…</p>;
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-gray-500">
        These are the cash-out options users can choose, each with its own minimum in points. Add a <b>FlyDollar Credits</b> option to let users swap points
        for game credits: when you mark their request Paid, a code only they can use is made, and they redeem it on their Cash Out page.
      </p>
      {rows.length === 0 && <p className="text-[14px] text-gray-600">No options yet — users see &quot;Cash-out options are coming soon&quot;.</p>}
      {rows.map((m) => (
        <div key={m.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <PayoutBadge name={m.name} logo={m.logo} />
          <div className="min-w-0 flex-1 text-[14px]">
            <p className="text-[15px] font-bold text-ink">
              {m.name}{" "}
              <span className="font-normal text-gray-500">
                {m.kind === "credits"
                  ? `· FlyDollar Credits · 1 credit = ${m.points_per_credit.toLocaleString()} pts · from ${m.min_points.toLocaleString()} pts`
                  : `· from ${m.min_points.toLocaleString()} pts · asks for "${m.field_label}"`}
              </span>
            </p>
            {m.description && <p className="text-[13px] text-gray-500">{m.description}</p>}
          </div>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" checked={m.enabled} onChange={(e) => act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { enabled: e.target.checked } }); })} />
            {m.enabled ? "On" : "Off"}
          </label>
          <button className={btn2} onClick={() => {
            const v = prompt("Minimum points for this option:", String(m.min_points));
            if (v !== null) act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { min_points: Number(v) } }); return "Saved."; });
          }}>Edit minimum</button>
          {m.kind === "credits" && (
            <button className={btn2} onClick={() => {
              const v = prompt("Points for 1 FlyDollar Credit:", String(m.points_per_credit));
              if (v !== null) act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { points_per_credit: Number(v) } }); return "Saved."; });
            }}>Edit price</button>
          )}
          <LogoSelect value={m.logo} onChange={(logo) => act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { logo } }); return "Logo updated."; })} />
          <button className={btn2} onClick={() => confirm(`Delete ${m.name}?`) && act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "DELETE" }); return "Deleted."; })}>Delete</button>
        </div>
      ))}
      <div className={card}>
        <p className="text-[15px] font-bold text-ink">Add a cash-out option</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <select
            className={`${input} sm:col-span-2`}
            value={f.kind}
            onChange={(e) => {
              const kind = e.target.value as "payout" | "credits";
              setF(kind === "credits"
                ? { ...f, kind, name: f.name || "FlyDollar Credits", logo: "flycredits", min_points: f.points_per_credit }
                : { ...f, kind, logo: f.logo === "flycredits" ? "" : f.logo });
            }}
          >
            <option value="payout">Payout (PayPal, crypto, gift card…)</option>
            <option value="credits">FlyDollar Credits (points → game credits)</option>
          </select>
          <input className={input} placeholder="Name, e.g. PayPal" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          {f.kind === "credits" ? (
            <label className="text-[13px] text-gray-500">
              Points for 1 credit
              <input className={`${input} mt-1`} type="number" min={1} value={f.points_per_credit} onChange={(e) => setF({ ...f, points_per_credit: Number(e.target.value), min_points: Number(e.target.value) })} />
            </label>
          ) : (
            <input className={input} placeholder='What users enter, e.g. "PayPal email"' value={f.field_label} onChange={(e) => setF({ ...f, field_label: e.target.value })} />
          )}
          <input className={input} placeholder="Short description (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <input className={input} type="number" min={1} step={1} value={f.min_points} onChange={(e) => setF({ ...f, min_points: Number(e.target.value) })} />
          <div className="flex items-center gap-3 sm:col-span-2">
            <LogoSelect value={f.logo} onChange={(logo) => setF({ ...f, logo })} />
            {f.name.trim() && <PayoutBadge name={f.name} logo={f.logo} />}
            <span className="text-[13px] text-gray-500">Preview of the badge users see</span>
          </div>
        </div>
        <button className={`${btn} mt-3`} disabled={!f.name.trim()} onClick={() => act(async () => {
          await api("/api/admin/payout-methods", { body: f });
          setF(blankM);
          return "Cash-out option added.";
        })}>Add option</button>
      </div>
    </div>
  );
}

/* ---------- users ---------- */

function Users({ act, tick }: { act: Act; tick: number }) {
  const [rows, setRows] = useState<AUser[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { api<{ users: AUser[] }>("/api/admin/users").then((d) => setRows(d.users)).catch(() => {}); }, [tick]);
  if (!rows) return <p className="text-[14px] text-gray-500">Loading…</p>;
  const list = rows.filter((u) => !q || `${u.email} ${u.name ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  const patch = (u: AUser, body: object, done: string) => act(async () => { await api(`/api/admin/users/${u.id}`, { method: "PATCH", body }); return done; });
  return (
    <div>
      <input className={`${input} mb-3 max-w-xs`} placeholder="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="overflow-x-auto bg-panel-dark">
        <table className="w-full text-[14px]">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr><th className="px-3 py-2">User</th><th className="px-3">Balance</th><th className="px-3">Earned</th><th className="px-3">Offers</th><th className="px-3">Paid out</th><th className="px-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((u) => (
              <tr key={u.id} className={u.banned ? "bg-red-500/10" : ""}>
                <td className="px-3 py-2">
                  <Flag code={u.country} className="mr-1.5 h-3 w-[18px] align-[-1px]" />
                  <span className="font-semibold">{u.name || "—"}</span> <span className="text-gray-500">{u.email}</span>
                  <span className="ml-1 text-[13px] text-gray-400">#{u.id}</span>
                  {u.banned && <span className="ml-2 rounded bg-red-600 px-1.5 text-[13px] font-bold text-white">BANNED</span>}
                  {u.chat_role === "mod" && <span className="ml-1 rounded bg-emerald-600 px-1.5 text-[13px] font-bold text-white">MOD</span>}
                  {u.chat_muted && <span className="ml-1 rounded bg-gray-300 px-1.5 text-[13px] font-bold text-white">MUTED</span>}
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[13px] text-gray-500">
                    <CountrySelect value={u.country} onChange={(c) => patch(u, { country: c }, "Country saved.")} />
                    <label className="flex items-center gap-1">
                      <input type="checkbox" checked={u.chat_role === "mod"} onChange={(e) => patch(u, { chat_mod: e.target.checked }, e.target.checked ? "Now a MOD." : "No longer a MOD.")} />
                      MOD
                    </label>
                    <label className="flex items-center gap-1" title="Lets this user delete their own chat messages">
                      <input type="checkbox" checked={u.chat_can_delete} onChange={(e) => patch(u, { chat_can_delete: e.target.checked }, e.target.checked ? "Can delete own messages." : "Can't delete own messages.")} />
                      Can delete own messages
                    </label>
                  </div>
                </td>
                <td className="px-3">{Math.floor(u.balance).toLocaleString()}</td>
                <td className="px-3">{Math.floor(u.earned).toLocaleString()}</td>
                <td className="px-3">{u.offers}</td>
                <td className="px-3">{usd(Math.round(u.paid_points / 10))}</td>
                <td className="space-x-1 whitespace-nowrap px-3 py-2 text-right">
                  <button className={btn2} onClick={() => {
                    const n = prompt("Points to add (use a minus sign to remove):");
                    if (!n) return;
                    const reason = prompt("Reason (the user sees it in their history):");
                    if (reason) patch(u, { adjust: Number(n), reason }, "Points adjusted.");
                  }}>Adjust</button>
                  <button className={btn2} onClick={() => patch(u, { chat_muted: !u.chat_muted }, u.chat_muted ? "Unmuted." : "Muted in chat.")}>{u.chat_muted ? "Unmute" : "Mute"}</button>
                  <button className={btn2} onClick={() => (u.banned || confirm(`Ban ${u.email}? They can't open offerwalls, chat or cash out.`)) && patch(u, { banned: !u.banned }, u.banned ? "Unbanned." : "Banned.")}>{u.banned ? "Unban" : "Ban"}</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-500">No users.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- conversions & postback log ---------- */

function Conversions({ tick }: { tick: number }) {
  const [rows, setRows] = useState<Conv[] | null>(null);
  useEffect(() => { api<{ conversions: Conv[] }>("/api/admin/conversions").then((d) => setRows(d.conversions)).catch(() => {}); }, [tick]);
  if (!rows) return <p className="text-[14px] text-gray-500">Loading…</p>;
  return (
    <div className="overflow-x-auto bg-panel-dark">
      <table className="w-full text-[14px]">
        <thead className="bg-gray-50 text-left text-gray-500">
          <tr><th className="px-3 py-2">When</th><th className="px-3">Wall</th><th className="px-3">User</th><th className="px-3">Transaction</th><th className="px-3">Points</th><th className="px-3">Revenue</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((c) => (
            <tr key={c.id}>
              <td className="whitespace-nowrap px-3 py-2 text-gray-500">{new Date(c.created_at).toLocaleString()}</td>
              <td className="px-3">{c.wall}</td>
              <td className="px-3">{c.email}</td>
              <td className="px-3 font-mono text-[13px]">{c.txn_id}{c.offer_name ? <span className="ml-1 font-sans text-gray-500">{c.offer_name}</span> : null}</td>
              <td className={`px-3 font-semibold ${c.points < 0 ? "text-red-400" : c.reversed ? "text-gray-400 line-through" : "text-emerald-400"}`}>{c.points > 0 ? "+" : ""}{c.points}</td>
              <td className="px-3">{c.usd !== null ? `$${c.usd.toFixed(2)}` : "—"}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-500">No conversions yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function PostbackLog({ act, tick }: { act: Act; tick: number }) {
  const [rows, setRows] = useState<Log[] | null>(null);
  useEffect(() => { api<{ log: Log[] }>("/api/admin/postbacks").then((d) => setRows(d.log)).catch(() => {}); }, [tick]);
  if (!rows) return <p className="text-[14px] text-gray-500">Loading…</p>;
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-gray-500">
        Every postback received, accepted or refused — use it to check a new network&apos;s settings. After fixing a setting (like a missing secret),
        press <b>Retry</b> on a refused one to process it again. Signatures are still checked and each transaction only counts once.
      </p>
      {rows.map((l) => (
        <div key={l.id} className={`${card} text-[13px]`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded px-1.5 font-bold text-white ${l.ok ? "bg-emerald-600" : "bg-red-600"}`}>{l.ok ? "OK" : "REFUSED"}</span>
            <span className="font-semibold">{l.slug}</span>
            <span className="text-gray-600">{l.result}</span>
            <span className="ml-auto text-gray-400">{new Date(l.created_at).toLocaleString()} · {l.ip || "no ip"}</span>
            {!l.ok && (l.retried_at ? (
              <span className="text-gray-500">retried</span>
            ) : (
              <button
                className={btn2}
                title="Run this postback again with the same data, e.g. after fixing the secret"
                onClick={() => act(async () => { await api(`/api/admin/postbacks/${l.id}/retry`, { body: {} }); return "Retried: accepted."; })}
              >
                Retry
              </button>
            ))}
          </div>
          <code className="mt-1 block break-all text-gray-500">{l.query}</code>
        </div>
      ))}
      {rows.length === 0 && <p className="text-[14px] text-gray-500">No postbacks received yet.</p>}
    </div>
  );
}

/** Logo picker: automatic (from the name), a built-in logo, or an image link. */
function LogoSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const custom = value.startsWith("https://");
  return (
    <select
      className="border border-field bg-deep px-2 py-1.5 text-[13px] text-ink"
      value={custom ? "__url" : value}
      onChange={(e) => {
        if (e.target.value === "__url") {
          const url = prompt("Image link (https://…) for this logo:", custom ? value : "");
          if (url) onChange(url.trim());
        } else onChange(e.target.value);
      }}
    >
      <option value="">Logo: automatic</option>
      {LOGOS.map((l) => <option key={l.key} value={l.key}>Logo: {l.label === "ethereum" ? "Ethereum" : l.label}</option>)}
      <option value="__url">Logo: image link…</option>
    </select>
  );
}

/** Country (shown as a flag). Users can't change it; only the admin can correct it. */
function CountrySelect({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const list = React.useMemo(
    () => COUNTRY_CODES.map((c) => ({ c, n: countryName(c) })).filter((x) => x.n.toLowerCase() !== x.c).sort((a, b) => a.n.localeCompare(b.n)),
    []
  );
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="max-w-[150px] border border-field bg-deep px-1.5 py-1 text-[13px] text-ink">
      <option value="">No country</option>
      {list.map((x) => <option key={x.c} value={x.c}>{x.n}</option>)}
    </select>
  );
}

/* ---------- game ---------- */

type Prize = { symbol: string; points: number; weight: number };
const SYMBOL_NAMES: Record<string, string> = { fly: "FlyDollar @ (jackpot)", gem: "Diamond", gold: "Gold coin", cash: "Cash" };

function GameAdmin({ act, tick }: { act: Act; tick: number }) {
  const [d, setD] = useState<{ settings: { win_pct: number; prizes: Prize[] }; stats: { plays: number; wins: number; points_paid: number; credits_given: number } } | null>(null);
  const [f, setF] = useState<{ win_pct: number; prizes: Prize[] } | null>(null);
  useEffect(() => {
    api<NonNullable<typeof d>>("/api/admin/game").then((x) => { setD(x); setF(x.settings); }).catch(() => {});
  }, [tick]);
  if (!d || !f) return <p className="text-[14px] text-gray-500">Loading…</p>;
  const total = f.prizes.reduce((t, p) => t + (p.points > 0 ? p.weight : 0), 0);
  const avg = total ? f.prizes.reduce((t, p) => t + (p.points > 0 ? (p.weight / total) * p.points : 0), 0) * (f.win_pct / 100) : 0;
  const setPrize = (i: number, k: "points" | "weight", v: number) => setF({ ...f, prizes: f.prizes.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-gray-500">
        Users get FlyDollar Credits only from credits codes (Bonus Codes tab → Gives: FlyDollar Credits). Each game costs 1 credit: the user flips
        3 of 27 squares and wins if all 3 match. Users can play until their credits are used up; then the game is hidden until they get more.
      </p>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat k="Games played" v={d.stats.plays.toLocaleString()} />
        <Stat k="Wins" v={`${d.stats.wins.toLocaleString()}${d.stats.plays ? ` (${Math.round((d.stats.wins / d.stats.plays) * 100)}%)` : ""}`} />
        <Stat k="Points won" v={d.stats.points_paid.toLocaleString()} />
        <Stat k="Credits given" v={d.stats.credits_given.toLocaleString()} />
      </div>
      <div className={card}>
        <p className="text-[15px] font-bold text-ink">Odds and prizes</p>
        <label className="mt-3 block max-w-xs text-[13px] font-semibold text-gray-700">
          Win chance per game (%)
          <input className={`${input} mt-1`} type="number" min={0} max={100} value={f.win_pct} onChange={(e) => setF({ ...f, win_pct: Number(e.target.value) })} />
        </label>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead><tr className="text-left text-[13px] text-gray-500"><th className="py-1">Three of a kind</th><th>Prize (points)</th><th>How often (weight)</th><th>Share of wins</th></tr></thead>
            <tbody>
              {f.prizes.map((p, i) => (
                <tr key={p.symbol} className="border-t border-line">
                  <td className="py-2 pr-3 font-semibold">{SYMBOL_NAMES[p.symbol] ?? p.symbol}</td>
                  <td className="pr-3"><input className={`${input} w-28`} type="number" min={0} value={p.points} onChange={(e) => setPrize(i, "points", Number(e.target.value))} /></td>
                  <td className="pr-3"><input className={`${input} w-24`} type="number" min={0} value={p.weight} onChange={(e) => setPrize(i, "weight", Number(e.target.value))} /></td>
                  <td className="text-gray-500">{total && p.points > 0 ? `${Math.round((p.weight / total) * 100)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[13px] text-gray-500">
          On average each credit pays out about <b className="text-ink">{Math.round(avg).toLocaleString()} points</b> (${(avg / 1000).toFixed(3)}). Set a prize to 0 to turn it off.
        </p>
        <button className={`${btn} mt-3`} onClick={() => act(async () => { await api("/api/admin/game", { method: "PUT", body: f }); return "Game settings saved."; })}>
          Save
        </button>
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className={card}>
      <p className="text-[13px] text-gray-500">{k}</p>
      <p className="mt-1 text-xl font-extrabold text-ink">{v}</p>
    </div>
  );
}
