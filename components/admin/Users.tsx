"use client";

import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import Flag, { countryName } from "@/components/Flag";
import { COMPLETION_MIN } from "@/lib/rank";
import { COUNTRY_CODES } from "@/lib/countryCodes";
import { Empty, Figure, HAIR, Head, Loading, Status, Switch, Tabs, box, btn, btn2, danger, input, label, list, num, usd, type SectionProps } from "./ui";

type AUser = { id: number; email: string; name: string | null; created_at: string; banned: boolean; chat_muted: boolean; country: string; chat_role: string; chat_can_delete: boolean; balance: number; earned: number; offers: number; paid_points: number; flag: string; flag_note: string; trusted: boolean; completion: number };
/** Something the admin should look at: an automatic check, or a Completion rate that is too low. */
export const needsReview = (u: Pick<AUser, "flag" | "banned" | "completion">) => !u.banned && (!!u.flag || u.completion < COMPLETION_MIN);
type View = "all" | "review" | "suspended";
const VIEWS: Record<View, (u: AUser) => boolean> = { all: () => true, review: needsReview, suspended: (u) => u.banned };

export default function Users({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<AUser[] | null>(null);
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { api<{ users: AUser[] }>("/api/admin/users").then((d) => setRows(d.users)).catch(() => {}); }, [tick]);
  const shown = rows?.filter((u) => VIEWS[view](u) && (!q || `${u.email} ${u.name ?? ""} #${u.id}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <>
      <Head title="Users" action={<input type="search" aria-label="Search users" className={`${input} sm:!w-[220px]`} placeholder="Search users" value={q} onChange={(e) => setQ(e.target.value)} />}>
        Balances, chat rights, automatic checks and bans.
      </Head>
      <Checks act={act} tick={tick} />
      <div className="mb-3"><Tabs value={view} onChange={setView} options={(["all", "review", "suspended"] as const).map((v) => [v, `${{ all: "All", review: "To review", suspended: "Suspended" }[v]} (${rows?.filter(VIEWS[v]).length ?? 0})`])} /></div>
      {!shown ? <Loading /> : !shown.length ? <Empty>No users found.</Empty> : (
        <ul className={list}>
          {shown.map((u) => (
            <li key={u.id}>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <div className="min-w-[200px] flex-1">
                  <p className="flex flex-wrap items-center gap-x-2">
                    <Flag code={u.country} className="h-3 w-[18px]" />
                    <b className="font-semibold">{u.name || "No name"}</b>
                    {u.banned && <Status tone="bad">{u.flag ? "Suspended" : "Banned"}</Status>}
                    {needsReview(u) && <Status tone="wait">To review</Status>}
                    {u.chat_muted && <Status tone="wait">Muted</Status>}
                    {u.chat_role === "mod" && <Status tone="good">Moderator</Status>}
                  </p>
                  <p className="break-all text-[13px] text-gray-500">{u.email}, #{u.id}</p>
                  {u.flag && <p className="text-[13px] text-[#FFC76B]">{u.flag_note}</p>}
                  {u.completion < COMPLETION_MIN && <p className="text-[13px] text-[#FFC76B]">Completion rate {u.completion}%, below {COMPLETION_MIN}%{!u.banned && ". You can suspend this account."}</p>}
                </div>
                <dl className="grid w-full grid-cols-4 gap-x-4 sm:w-[300px]">
                  <Figure k="Balance">{num(u.balance)}</Figure>
                  <Figure k="Earned">{num(u.earned)}</Figure>
                  <Figure k="Offers">{num(u.offers)}</Figure>
                  <Figure k="Paid out">{usd(Math.round(u.paid_points / 10))}</Figure>
                </dl>
                <button type="button" className={`${btn2} sm:w-[76px]`} aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? null : u.id)}>{open === u.id ? "Close" : "Manage"}</button>
              </div>
              {open === u.id && <Manage u={u} act={act} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Manage({ u, act }: { u: AUser; act: SectionProps["act"] }) {
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null); // null = the delete form is closed
  const patch = (body: object, done: string) => act(async () => { await api(`/api/admin/users/${u.id}`, { method: "PATCH", body }); return done; });
  const countries = useMemo(
    () => COUNTRY_CODES.map((c) => ({ c, n: countryName(c) })).filter((x) => x.n.toLowerCase() !== x.c).sort((a, b) => a.n.localeCompare(b.n)),
    []
  );
  const row = "flex items-center justify-between gap-3";
  return (
    <div className={`grid gap-x-8 gap-y-5 border-t ${HAIR} bg-deep px-4 py-4 lg:grid-cols-2`}>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await patch({ adjust: Number(points), reason }, "Points adjusted.")) { setPoints(""); setReason(""); } }}>
        <p className="font-semibold">Adjust points</p>
        <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
          <label className={label}>Points<input className={`${input} mt-1`} type="number" step="any" placeholder="-100" value={points} onChange={(e) => setPoints(e.target.value)} /></label>
          <label className={label}>Reason (the member sees it)<input className={`${input} mt-1`} maxLength={150} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        </div>
        <button className={btn} disabled={!Number(points) || !reason.trim()}>Adjust points</button>
        <p className="text-[13px] text-gray-500">Use a minus sign to take points away.</p>
      </form>
      <div>
        <p className="mb-1 font-semibold">Account</p>
        <div className={row}>
          <span>Country</span>
          <select aria-label="Country" value={u.country} onChange={(e) => patch({ country: e.target.value }, "Country saved.")} className={`${input} !w-[190px] !py-1.5`}>
            <option value="">No country</option>
            {countries.map((x) => <option key={x.c} value={x.c}>{x.n}</option>)}
          </select>
        </div>
        <div className={`${row} mt-1`}><span>Chat moderator</span><Switch name="Chat moderator" on={u.chat_role === "mod"} onChange={(v) => patch({ chat_mod: v }, v ? "Now a moderator." : "No longer a moderator.")} /></div>
        <div className={row}><span>Can delete own messages</span><Switch name="Can delete own messages" on={u.chat_can_delete} onChange={(v) => patch({ chat_can_delete: v }, v ? "Can delete own messages." : "Can't delete own messages.")} /></div>
        <div className={row}><span>Muted in chat</span><Switch name="Muted in chat" on={u.chat_muted} onChange={(v) => patch({ chat_muted: v }, v ? "Muted in chat." : "Unmuted.")} /></div>
        <div className={row}><span>Skip automatic checks</span><Switch name="Skip automatic checks" on={u.trusted} onChange={(v) => patch({ trusted: v }, v ? "VPN and household checks are off for this member." : "Checks are on again.")} /></div>
        <div className="mt-2 flex flex-wrap gap-2">
          {u.flag && !u.banned && <button type="button" className={btn2} onClick={() => patch({ trusted: true }, "Cleared. This member won't be checked again.")}>Looks fine</button>}
          {u.completion < 100 && <button type="button" className={btn2} onClick={() => patch({ reset_completion: true }, "Completion rate is 100% again.")}>Reset completion ({u.completion}%)</button>}
          <button type="button" className={u.banned ? btn2 : `${danger} ${u.flag || u.completion < 100 ? "" : "-ml-3"}`} onClick={() => patch({ banned: !u.banned }, u.banned ? "Account is open again." : "Suspended.")}>{u.banned ? "Reopen account" : "Suspend account"}</button>
          <button type="button" className={danger} onClick={() => setConfirmEmail(confirmEmail === null ? "" : null)}>Delete account</button>
        </div>
      </div>
      {confirmEmail !== null && (
        <form className={`border-t ${HAIR} pt-4 lg:col-span-2`} onSubmit={(e) => { e.preventDefault(); act(async () => { await api(`/api/admin/users/${u.id}`, { method: "DELETE", body: { email: confirmEmail } }); return "Account deleted."; }); }}>
          <p className="font-semibold">Delete this account for good?</p>
          <p className="mt-1 max-w-[70ch] text-[13px] text-gray-600">This removes the name, email, password, messages, payment details and {num(u.balance)} points of balance. Past payments stay in your records without a name. It can&apos;t be undone.</p>
          <label className={`${label} mt-3`}>Type {u.email} to confirm<input autoFocus autoComplete="off" className={`${input} mt-1`} value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} /></label>
          <div className="mt-3 flex gap-2">
            <button className={btn} disabled={confirmEmail.trim().toLowerCase() !== u.email}>Delete account</button>
            <button type="button" className={btn2} onClick={() => setConfirmEmail(null)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

type Guard = { has_key: boolean; last_status: string; last_at: string | null };

/** State of the automatic checks, and the key of the VPN service. */
function Checks({ act, tick }: SectionProps) {
  const [g, setG] = useState<Guard | null>(null);
  const [key, setKey] = useState<string | null>(null); // null = the form is closed
  useEffect(() => { api<Guard>("/api/admin/guard").then(setG).catch(() => {}); }, [tick]);
  if (!g) return null;
  const bad = !!g.last_status && g.last_status !== "ok";
  return (
    <div className={`${box} mb-3 px-4 py-3`}>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <div className="min-w-[220px] flex-1">
          <p className="flex flex-wrap items-center gap-x-3"><b className="font-semibold">VPN and household check</b><Status tone={bad ? "bad" : g.has_key ? "good" : "wait"}>{bad ? "Not working" : g.has_key ? "On" : "Needs a key"}</Status></p>
          <p className="text-[13px] text-gray-500">
            {bad ? `Last answer from proxycheck.io: ${g.last_status}` : g.has_key ? "Every sign-up and login is checked." : "Add a free proxycheck.io key. Without it only a few checks a day may work."}
          </p>
        </div>
        {key === null && <button type="button" className={btn2} onClick={() => setKey("")}>{g.has_key ? "Change key" : "Add key"}</button>}
      </div>
      {key !== null && (
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act(async () => { await api("/api/admin/guard", { method: "PUT", body: { key } }); return key.trim() ? "Key saved." : "Key removed."; })) setKey(null); }}>
          <input autoFocus autoComplete="off" aria-label="proxycheck.io API key" placeholder="API key from your proxycheck.io dashboard" className={`${input} min-w-[200px] flex-1`} value={key} onChange={(e) => setKey(e.target.value)} />
          <button className={btn}>Save key</button>
          <button type="button" className={btn2} onClick={() => setKey(null)}>Cancel</button>
        </form>
      )}
    </div>
  );
}
