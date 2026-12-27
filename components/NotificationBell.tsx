"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import NavIcon from "./NavIcon";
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
    else router.push("/profile.cgi"); // cash-out requests and the points history
  };

  return (
    <div ref={box} className="flex items-center">
      <button type="button" onClick={toggle} aria-expanded={open} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className={className}>
        <span className="relative">
          <NavIcon name="bell" />
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 box-content h-2.5 w-2.5 rounded-full border-2 border-navy bg-red" />}
        </span>
      </button>
      {open && (
        <div className="absolute right-3 top-full z-30 mt-1 w-[360px] max-w-[calc(100%-24px)] overflow-hidden fd-win text-[14px] text-ink md:right-7">
          <h2 className="border-b border-line px-4 py-3 text-[16px]">Notifications</h2>
          {items.length === 0 ? (
            <p className="px-4 py-5 text-gray-700">Nothing yet. Points, cash-outs and support replies will show here.</p>
          ) : (
            <ul className="max-h-[380px] divide-y divide-line overflow-y-auto">
              {items.map((i) => (
                <li key={i.id}>
                  <button type="button" onClick={() => go(i)} className={`block w-full px-4 py-3 text-left transition-colors hover:bg-soft ${i.unread ? "bg-[#EDF2FF]" : ""}`}>
                    <span className="flex items-center gap-2">
                      <span className={i.kind === "rejected" || i.kind === "reversal" ? "text-bad" : i.kind === "support" ? "text-link" : "text-good"}><NavIcon name={ICON[i.kind] ?? "chat"} className="h-5 w-5" /></span>
                      <b className="min-w-0 flex-1 font-semibold leading-snug">{title(i)}</b>
                      <span className="shrink-0 text-[12px] text-gray-500">{timeAgo(i.at)}</span>
                    </span>
                    {i.text && <span className="line-clamp-2 break-words mt-0.5 pl-7 text-[13px] text-gray-600">{i.text}</span>}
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
