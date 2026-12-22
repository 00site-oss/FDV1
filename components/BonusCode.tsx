"use client";

import React, { useEffect, useRef, useState } from "react";
import OfferwallCard from "@/components/OfferwallCard";
import { api } from "@/lib/client";
import { useAuth } from "@/components/providers/AuthProvider";

/** Earn page card + window for redeeming a bonus code. */
export default function BonusCode({ disabled = false }: { disabled?: boolean }) {
  const { refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [won, setWon] = useState<{ n: number; credits: boolean } | null>(null);
  const field = useRef<HTMLInputElement>(null);

  const check = () => api<{ available: boolean }>("/api/bonus").then((d) => setAvailable(d.available)).catch(() => {});
  useEffect(() => { check(); }, []);
  useEffect(() => {
    if (!open) return;
    setTimeout(() => field.current?.focus(), 50);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const start = () => { setCode(""); setErr(""); setWon(null); setOpen(true); };
  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true); setErr("");
    try {
      const r = await api<{ points: number; credits: number; reward: "points" | "credits" }>("/api/bonus", { body: { code } });
      setWon(r.reward === "credits" ? { n: r.credits, credits: true } : { n: r.points, credits: false });
      refresh();
      check();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <OfferwallCard
        w={{ slug: "bonus", name: "Redeem bonus code", category: "bonus", logo: "/logo.png", is_new: available && !disabled }}
        action="Redeem"
        onClick={disabled ? undefined : start}
      />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            role="dialog" aria-modal="true" aria-label="Redeem bonus code"
            className="relative w-full max-w-sm overflow-hidden rounded-xl border border-white/15 bg-[#121a20]/90 p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,.6)] backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(43,179,186,.2),transparent)]" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 rounded-md p-1 text-gray-500 hover:bg-white/10 hover:text-ink">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="FlyDollar" className="relative mx-auto h-9 w-auto" />

            {won !== null ? (
              <div className="relative mt-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-emerald-400">+{won.n.toLocaleString()}</p>
                {won.credits ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/credits-word.png" alt="FlyDollar Credits" className="mx-auto mt-1 h-4 w-auto" />
                    <p className="mt-1 text-sm text-gray-400">added. Use them to play the FlyDollar game.</p>
                    <a href="/game" className="fd-btn mt-5 block w-full rounded-lg py-2.5 font-bold">Play now →</a>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-gray-400">points added to your balance</p>
                    <button type="button" onClick={() => setOpen(false)} className="fd-btn mt-5 w-full rounded-lg py-2.5 font-bold">Done</button>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={redeem} className="relative mt-4">
                <h2 className="text-xl font-extrabold text-ink">Redeem bonus code</h2>
                <p className="mt-1 text-sm text-gray-400">Enter a code from FlyDollar to get free points or FlyDollar Credits.</p>
                <input
                  ref={field}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  maxLength={32}
                  placeholder="BONUS CODE"
                  autoComplete="off"
                  spellCheck={false}
                  className="mt-4 w-full rounded-lg border border-white/15 bg-black/30 px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.2em] text-ink outline-none placeholder:text-gray-600 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
                {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
                <button disabled={busy || !code.trim()} className="fd-btn mt-4 w-full rounded-lg py-3 font-bold disabled:opacity-50">
                  {busy ? "Checking…" : "Redeem"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
