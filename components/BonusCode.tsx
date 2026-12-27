"use client";

import React, { useEffect, useRef, useState } from "react";
import CopyCode from "@/components/CopyCode";
import Dialog from "@/components/Dialog";
import EarnTile from "@/components/EarnTile";
import { api } from "@/lib/client";
import { useAuth } from "@/components/providers/AuthProvider";

type Info = { available: boolean; allowed: boolean; from: string | null; codes: { id: number; code: string; points: number; reward: "points" | "credits"; expires_at: string | null }[] };

/** Earn page card + window for redeeming a bonus code. Closed for members below the rank set in Admin → Ranks. */
export default function BonusCode({ disabled = false }: { disabled?: boolean }) {
  const { refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<Info | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [won, setWon] = useState<{ n: number; credits: boolean } | null>(null);
  const field = useRef<HTMLInputElement>(null);

  const check = () => api<Info>("/api/bonus").then(setInfo).catch(() => {});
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
      <EarnTile
        w={{ slug: "bonus", name: "Bonus code", category: "bonus", logo: "/logo.png", is_new: !!info?.available && !disabled }}
        caption={info?.from ? `Bonus code, from ${info.from} rank` : "Bonus code"}
        onClick={disabled || !info?.allowed ? undefined : start}
      />

      {open && (
        <Dialog label="Bonus code" onClose={() => setOpen(false)}>
          {won !== null ? (
            <div>
              <p className="font-head text-[48px] font-bold leading-none text-gold">+{won.n.toLocaleString()}</p>
              {won.credits ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/credits-word.png" alt="FlyDollar Credits" className="mt-3 h-5 w-auto" />
                  <p className="mt-2 text-[14px] text-gray-700">added. Use them to play the FlyDollar game.</p>
                  <a href="/game.cgi" className="fd-btn mt-5 block w-full py-2.5 text-[15px]">Play now</a>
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
              <h2 className="text-[16px] leading-tight">Enter your code</h2>
              <div className="gl-field mt-3 flex h-[44px] items-stretch overflow-hidden pl-3 focus-within:!border-gold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/mark.svg" alt="" className="h-[20px] w-auto shrink-0 self-center" />
                <input
                  ref={field}
                  value={code}
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(""); }}
                  maxLength={32}
                  aria-label="Bonus code"
                  placeholder="Enter code"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-[16px] text-ink outline-none"
                />
                <button disabled={busy || !code.trim()} className="gl-key shrink-0 !rounded-none !border-y-0 !border-r-0 px-4 text-[14px]">
                  {busy ? "Checking…" : "Redeem"}
                </button>
              </div>
              {err && <p role="alert" className="mt-3 text-[14px] text-[#FFB3BA]">{err}</p>}
              {!!info?.codes.length && (
                <div className="mt-5 border-t border-line pt-4">
                  <h3 className="text-[14px]">Early codes for your rank</h3>
                  <ul className="fd-scroll mt-2 max-h-[190px] space-y-2 overflow-y-auto">
                    {info.codes.map((c) => (
                      <li key={c.id} className="flex items-center gap-3">
                        <span className="min-w-0 flex-1 text-[13px] text-gray-700"><b className="block text-gold">{c.points.toLocaleString()} {c.reward === "credits" ? "credits" : "points"}</b>{c.expires_at ? `Until ${new Date(c.expires_at).toLocaleDateString([], { month: "short", day: "numeric" })}` : "No end date"}</span>
                        <CopyCode code={c.code} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
