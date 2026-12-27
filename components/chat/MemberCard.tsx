"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import Flag, { countryName } from "@/components/Flag";
import Medal from "@/components/Medal";
import { RANKS, RANK_TOP } from "@/lib/rank";
import { nameColor, type ChatMsg, type Role } from "./ChatPanel";

type Stats = { owner?: boolean; hidden?: boolean; score?: number; completed: number; earned: number; active: number; days: number; joined: string };

/**
 * Card of the member who wrote message `m`: rank badge and stats, then Reply for everyone; Delete where allowed;
 * Mute for MODs and the owner; Make/Remove MOD for the owner.
 */
export default function MemberCard({ m, me, myRole, onClose, onReply, onAction, onDelete }: {
  m: ChatMsg; me: number; myRole: Role;
  onClose: () => void; onReply: () => void; onAction: (a: "mute" | "unmute" | "mod" | "unmod") => void; onDelete?: () => void;
}) {
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<Stats>(`/api/members/${m.user_id}`).then(setS).catch((e) => setErr(e.message)); }, [m.user_id]);
  useEffect(() => {
    // Escape closes the card first, not the whole chat
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", esc, true);
    return () => document.removeEventListener("keydown", esc, true);
  }, [onClose]);

  const self = m.user_id === me;
  const owner = m.chatRole === "owner";
  const rank = RANKS[m.tier - 1];
  const canMute = !self && myRole !== "user" && !owner && (myRole === "owner" || m.chatRole !== "mod");
  const canMod = !self && myRole === "owner" && !owner;
  const act = "rounded-[6px] border border-field px-3 py-1.5 text-[13px] font-semibold transition-colors hover:bg-panel-on";

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040816]/75 p-3" onClick={onClose}>
      <div role="dialog" aria-label={`Profile of ${m.name}`} onClick={(e) => e.stopPropagation()} className="fd-scroll relative max-h-full w-full max-w-[330px] overflow-y-auto rounded-[12px] border border-line bg-pop p-4">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-1.5 top-1.5 p-2 text-gray-600 hover:text-gold">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="flex items-center gap-3 pr-7">
          <span aria-hidden className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[8px] border border-[#4A629A] bg-[#0A1328] font-head text-[22px] font-bold ${nameColor(m.user_id)}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {owner ? <img src="/mark.svg" alt="" className="h-6 w-auto" /> : m.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="break-words font-head text-[16px] font-bold leading-tight">{m.name}</p>
            {m.country && <p className="mt-1 flex items-center gap-1.5 text-[13px] text-gray-600"><Flag code={m.country} className="h-[11px] w-[16px]" />{countryName(m.country)}</p>}
          </div>
        </div>

        <p className="mt-3 flex flex-wrap gap-2 text-[13px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1" style={{ color: owner ? "#FF8A96" : rank?.color ?? "#8B9AC0", borderColor: "currentColor" }}>
            {!owner && <Medal color={rank?.color ?? "#8B9AC0"} className="h-[17px] w-[17px]" />}{owner ? "Owner" : rank ? `${rank.name} rank` : "No rank"}
          </span>
          {m.chatRole === "mod" && <span className="inline-flex items-center rounded-full border border-current px-2.5 py-1 text-gold">Moderator</span>}
        </p>

        <div className="mt-3 min-h-[24px] text-[14px]">
          {err ? <p role="alert" className="text-red-300">{err}</p>
          : !s ? <p className="text-gray-600">Loading…</p>
          : s.owner ? <p className="text-gray-700">Runs FlyDollar.</p>
          : s.score === undefined ? <p className="text-gray-700">This member keeps their profile hidden.</p>
          : (
            <>
              <span aria-hidden className="block h-2 overflow-hidden rounded-full bg-[#22304F]">
                <span className="block h-full rounded-full bg-[#F58A2E]" style={{ width: `${(s.score / RANK_TOP) * 100}%`, backgroundImage: "linear-gradient(90deg, #FFAE34, #F2682A)" }} />
              </span>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                <Stat k="Rank points">{s.score} / {RANK_TOP}</Stat>
                <Stat k="Offers completed">{s.completed.toLocaleString()}</Stat>
                <Stat k="Points earned">{Math.floor(s.earned).toLocaleString()}</Stat>
                <Stat k="Active days">{s.days ? `${s.active} of ${s.days}` : "New today"}</Stat>
                <Stat k="Member since">{new Date(s.joined).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</Stat>
              </dl>
              {s.hidden && <p className="mt-2.5 text-[13px] text-gray-600">{self ? "Only you and the owner can see this. Your profile is hidden." : "Hidden from other members."}</p>}
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
          {!self && <button type="button" className={act} onClick={onReply}>Reply</button>}
          {canMute && <button type="button" className={act} onClick={() => onAction(m.muted ? "unmute" : "mute")}>{m.muted ? "Unmute" : "Mute"}</button>}
          {canMod && <button type="button" className={act} onClick={() => onAction(m.chatRole === "mod" ? "unmod" : "mod")}>{m.chatRole === "mod" ? "Remove MOD" : "Make MOD"}</button>}
          {onDelete && <button type="button" className={`${act} text-[#FF8A96]`} onClick={onDelete}>Delete message</button>}
          <span className="w-full text-[12px] text-gray-600">Wrote this {new Date(m.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
        </div>
      </div>
    </div>
  );
}

const Stat = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div><dt className="text-[12px] text-gray-600">{k}</dt><dd className="font-semibold tabular-nums">{children}</dd></div>
);
