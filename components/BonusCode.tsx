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
        w={{ slug: "bonus", name: "Bonus code", category: "bonus", logo: "/logo.png", is_new: available && !disabled }}
        text="Got a code? Redeem it here."
        action="Redeem"
        onClick={disabled ? undefined : start}
      />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#120306]/85 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog" aria-modal="true" aria-label="Redeem bonus code"
            className="relative w-full max-w-sm bg-panel p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 z-10 p-2.5 text-gray-600 hover:text-mint">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            {won !== null ? (
              <div>
                <p className="font-head text-[48px] font-bold leading-none text-mint">+{won.n.toLocaleString()}</p>
                {won.credits ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/credits-word.png" alt="FlyDollar Credits" className="mt-3 h-5 w-auto" />
                    <p className="mt-2 text-[14px] text-gray-700">added. Use them to play the FlyDollar game.</p>
                    <a href="/game" className="fd-btn mt-5 block w-full py-2.5 text-[15px]">Play now</a>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-[14px] text-gray-700">points added to your balance</p>
                    <button type="button" onClick={() => setOpen(false)} className="fd-btn mt-5 w-full py-2.5 text-[15px]">Done</button>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={redeem}>
                <h2 className="pr-8 text-[20px] leading-tight">Redeem bonus code</h2>
                <p className="mt-3 text-[14px] text-gray-700">Enter a code from FlyDollar to get free points or FlyDollar Credits.</p>
                <input
                  ref={field}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  maxLength={32}
                  aria-label="Bonus code"
                  autoComplete="off"
                  spellCheck={false}
                  className="mt-4 w-full border border-field bg-deep px-3 py-2 text-[20px] font-bold tracking-[0.08em] text-ink outline-none focus:border-mint"
                />
                {err && <p className="mt-3 text-[14px] text-red-300">{err}</p>}
                <button disabled={busy || !code.trim()} className="fd-btn mt-5 w-full py-2.5 text-[15px] disabled:opacity-50">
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
