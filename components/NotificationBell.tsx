"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import GlossIcon from "./GlossIcon";
import { useAuth } from "./providers/AuthProvider";
import { openSupport } from "./chat/dock";

type Item = { id: string; kind: string; amount: number; text: string; at: string; unread: boolean };

const n = (x: number) => (Math.floor(Math.abs(x) * 100) / 100).toLocaleString(); // small rank extras can be half a point
const ICON: Record<string, string> = { offer: "coins", admin: "coins", rank: "badge", reversal: "back", paid: "paid", rejected: "rejected" };
function title(i: Item) {
  switch (i.kind) {
    case "offer": return `${n(i.amount)} points added`;
    case "rank": return i.amount < 0 ? `${n(i.amount)} extra points taken back` : `${n(i.amount)} extra points for your rank`;
    case "reversal": return `Chargeback: ${n(i.amount)} points taken back`;
    case "admin": return `${n(i.amount)} points ${i.amount < 0 ? "removed" : "added"} by FlyDollar`;
    case "paid": return "Cash-out paid";
    case "rejected": return `Cash-out rejected, ${n(i.amount)} points returned`;
    default: return "Support replied";
  }
}

/** Bell in the top bar: a red dot when something new happened, and the list. */
export default function NotificationBell({ className }: { className: string }) {
  const { refresh } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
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
    setOpen(!open);
  };
  const go = (i: Item) => {
    setOpen(false);
    if (i.kind === "support") openSupport();
    else router.push("/profile"); // cash-out requests and the points history
  };

  return (
    <div ref={box} className="flex">
      <button type="button" onClick={toggle} aria-expanded={open} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className={className}>
        <span className="relative">
          <svg viewBox="0 0 24 24" aria-hidden className="h-[23px] w-[23px]" fill="url(#bell)"><defs><linearGradient id="bell" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FFE08A" /><stop offset="1" stopColor="#F59A1B" /></linearGradient></defs><path d="M12 2a2 2 0 0 0-2 2v.6A6.5 6.5 0 0 0 5.5 11v5L3.5 18v1h17v-1l-2-2v-5A6.5 6.5 0 0 0 14 4.6V4a2 2 0 0 0-2-2zM9.5 20a2.5 2.5 0 0 0 5 0z" /></svg>
          {unread > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#34383D] bg-[#FF3B52] box-content" />}
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-px w-[340px] max-w-full overflow-hidden rounded-[4px] border-2 gl-line gl-dock text-[14px] text-ink shadow-[0_12px_28px_rgba(0,0,0,.45)]">
          <h2 className="gl-title flex text-[16px]"><span className="gl-head px-4 py-2">Notifications{items.some((i) => i.unread) && <span className="relative -top-1.5 ml-1.5 inline-block h-2 w-2 rounded-full bg-[#FF9A2E]" />}</span></h2>
          {items.length === 0 ? (
            <p className="px-4 py-5 text-gray-700">Nothing yet. Points, cash-outs and support replies will show here.</p>
          ) : (
            <ul className="fd-scroll max-h-[360px] overflow-y-auto">
              {items.map((i) => (
                <li key={i.id}>
                  <button type="button" onClick={() => go(i)} className={`gl-split block w-full px-4 py-2.5 text-left transition-colors hover:bg-white/10 ${i.unread ? "bg-white/10" : ""}`}>
                    <span className="flex items-center gap-2">
                      <GlossIcon name={ICON[i.kind] ?? "chat"} className="h-[20px] w-[20px]" />
                      <b className="min-w-0 flex-1 font-semibold leading-snug">{title(i)}</b>
                      <span className="shrink-0 text-[12px] text-gray-500">{timeAgo(i.at)}</span>
                    </span>
                    {i.text && <span className="line-clamp-2 break-words mt-0.5 text-[13px] text-gray-600">{i.text}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
