"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import { useAuth } from "./providers/AuthProvider";
import { openSupport } from "./chat/openSupport";
import History, { RoundIcon } from "./History";

type Item = { id: string; kind: string; amount: number; text: string; at: string; unread: boolean };

const n = (x: number) => Math.floor(Math.abs(x)).toLocaleString();
function title(i: Item) {
  switch (i.kind) {
    case "offer": return `${n(i.amount)} points added`;
    case "reversal": return `Chargeback: ${n(i.amount)} points taken back`;
    case "admin": return `${n(i.amount)} points ${i.amount < 0 ? "removed" : "added"} by FlyDollar`;
    case "paid": return "Cash-out paid";
    case "rejected": return `Cash-out rejected, ${n(i.amount)} points returned`;
    case "chat-mute": return "You were muted in chat";
    case "chat-unmute": return "You can write in chat again";
    case "chat-mod": return "You're now a chat moderator";
    case "chat-unmod": return "You're no longer a chat moderator";
    case "chat-delete": return "A moderator removed your message";
    default: return "Support replied";
  }
}

const GOOD = "bg-emerald-400/15 text-emerald-400", BAD = "bg-red-500/15 text-[#FF8A96]", INFO = "bg-gray-100 text-gray-800";
const CHAT = "M4 5h16v11H9l-5 4z";
/** Icon and colour per kind of notification. */
function look(i: Item): [string, string] {
  switch (i.kind) {
    case "offer": return ["M5 12.5l4.5 4.5L19 7.5", GOOD];
    case "reversal": return ["M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3", BAD];
    case "admin": return ["M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", INFO];
    case "paid": return ["M3 7h18v12H3zM16 13h2M3 7l3-3h12l3 3", GOOD];
    case "rejected": return ["M6 6l12 12M18 6L6 18", BAD];
    case "chat-mute": case "chat-delete": return [CHAT, BAD];
    default: return [CHAT, INFO];
  }
}

/** Bell in the top bar: a red dot when something new happened. Opens the notifications and the member's points activity. */
export default function NotificationBell({ className }: { className: string }) {
  const { refresh } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"news" | "activity">("news");
  const newest = useRef<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (document.hidden) return;
    try {
      const d = await api<{ items: Item[]; unread: number }>("/api/notifications");
      setItems(d.items);
      setUnread(d.unread);
      const top = d.items[0]?.id ?? "";
      if (newest.current !== null && newest.current !== top) refresh(); // something changed: update the balance too
      newest.current = top;
    } catch { /* try again on the next tick */ }
  }, [refresh]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    document.addEventListener("visibilitychange", load);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const toggle = () => {
    if (!open && unread) {
      setUnread(0);
      api("/api/notifications", { method: "POST", body: {} }).catch(() => {});
    }
    setTab("news");
    setOpen(!open);
  };
  const go = (i: Item) => {
    setOpen(false);
    if (i.kind === "support" || i.kind.startsWith("chat-")) {
      if (i.kind === "support") openSupport();
      if (window.matchMedia("(max-width: 767px)").matches) router.push("/chat");
    } else router.push(i.kind === "paid" || i.kind === "rejected" ? "/wallet#request" : "/wallet#history");
  };

  return (
    <div ref={box} className="flex">
      <button type="button" onClick={toggle} aria-expanded={open} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className={className}>
        <span className="relative">
          <svg viewBox="0 0 24 24" aria-hidden className="h-[21px] w-[21px]" fill="currentColor"><path d="M12 2a2 2 0 0 0-2 2v.6A6.5 6.5 0 0 0 5.5 11v5L3.5 18v1h17v-1l-2-2v-5A6.5 6.5 0 0 0 14 4.6V4a2 2 0 0 0-2-2zM9.5 20a2.5 2.5 0 0 0 5 0z" /></svg>
          {unread > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-panel bg-[#FF3B52] box-content" />}
        </span>
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" className="absolute right-0 top-full z-30 mt-px flex max-h-[min(70vh,520px)] w-full flex-col border border-line bg-pop text-[14px] shadow-[0_12px_28px_rgba(0,0,0,.5)] sm:w-[380px] md:rounded-b-[8px]">
          <div className="flex gap-5 border-b border-line px-4">
            {([["news", "Notifications"], ["activity", "Points activity"]] as const).map(([v, l]) => (
              <button key={v} type="button" aria-pressed={tab === v} onClick={() => setTab(v)} className={`-mb-px min-h-[44px] border-b-2 font-head text-[13px] font-bold ${tab === v ? "border-brand-500 text-ink" : "border-transparent text-gray-600 hover:text-ink"}`}>{l}</button>
            ))}
          </div>
          <div className="fd-scroll min-h-0 flex-1 overflow-y-auto">
            {tab === "activity" ? <div className="px-4 py-3"><History limit={12} onLink={() => setOpen(false)} /></div> : items.length === 0 ? (
              <p className="px-4 py-5 text-gray-700">Nothing yet. Points, cash-outs and support replies will show here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((i) => {
                  const [d, tone] = look(i);
                  return (
                    <li key={i.id}>
                      <button type="button" onClick={() => go(i)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-gray-100 ${i.unread ? "bg-gray-50" : ""}`}>
                        <RoundIcon d={d} tone={tone} />
                        <span className="min-w-0 flex-1">
                          <b className="block leading-snug">{title(i)}</b>
                          {i.text && <span className="line-clamp-2 break-words text-gray-700">{i.text}</span>}
                          <span className="text-[13px] text-gray-500">{timeAgo(i.at)}</span>
                        </span>
                        {i.unread && <span aria-label="New" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FF3B52]" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <button type="button" onClick={() => { setOpen(false); router.push("/wallet#history"); if (location.pathname === "/wallet") document.getElementById("history")?.scrollIntoView(); }} className="min-h-[44px] border-t border-line text-[13px] font-semibold text-brand-400 hover:underline">See all history</button>
        </div>
      )}
    </div>
  );
}
