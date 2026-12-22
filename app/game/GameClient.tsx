"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { useAuth } from "@/components/providers/AuthProvider";

type Sym = "fly" | "gem" | "gold" | "cash" | "star" | "clover";
type Pick = { tile: number; symbol: Sym };
type Game = {
  credits: number; open: boolean; active: boolean; reason: string; tiles: number; picksAllowed: number;
  prizes: { symbol: Sym; points: number }[];
  play: { id: number; picks: Pick[]; status: "active" | "won" | "lost"; prize: number } | null;
};

const NAMES: Record<Sym, string> = { fly: "FlyDollar", gem: "Diamond", gold: "Gold", cash: "Cash", star: "Star", clover: "Clover" };
const EMOJI: Record<Exclude<Sym, "fly">, string> = { gem: "💎", gold: "🪙", cash: "💵", star: "⭐", clover: "🍀" };

function Symbol({ s, size = "text-2xl sm:text-3xl" }: { s: Sym; size?: string }) {
  if (s === "fly")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/credit-mark.png" alt="FlyDollar" className="h-7 w-7 drop-shadow-[0_0_6px_rgba(230,40,55,.6)] sm:h-9 sm:w-9" />;
  return <span className={`${size} leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,.5)]`}>{EMOJI[s]}</span>;
}

export default function GameClient() {
  const { refresh } = useAuth();
  const [g, setG] = useState<Game | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { api<Game>("/api/game").then(setG).catch((e) => setErr((e as Error).message)); }, []);

  const send = async (body: object) => {
    setBusy(true);
    setErr("");
    try {
      const r = await api<Game>("/api/game", { body });
      setG(r);
      if (r.play && r.play.status !== "active") refresh();
      else if ("action" in body && (body as { action: string }).action === "start") refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const play = g?.play;
  const playing = play?.status === "active";
  const done = play && play.status !== "active";
  const picked = new Map((play?.picks ?? []).map((p) => [p.tile, p.symbol]));
  const left = playing ? g!.picksAllowed - play!.picks.length : 0;

  return (
    <AppShell title="">
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] px-4 pb-6 pt-7 text-center shadow-[0_10px_40px_rgba(0,0,0,.4)] backdrop-blur-md sm:px-8">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#c0283a]/25 blur-[90px]" />
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2bb3ba]/25 blur-[90px]" />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/credits-logo.png" alt="FlyDollar Credits" className="relative mx-auto w-full max-w-[420px] drop-shadow-[0_6px_18px_rgba(0,0,0,.55)]" />
        <p className="relative mt-3 text-sm text-gray-400">Flip 3 squares. Match all 3 to win points.</p>

        {g && (
          <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-black/30 px-4 py-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/credit-mark.png" alt="" className="h-5 w-5" />
            <span className="text-sm font-extrabold text-amber-200">{g.credits.toLocaleString()}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">credit{g.credits === 1 ? "" : "s"}</span>
          </div>
        )}

        {/* prize table */}
        {g && g.prizes.length > 0 && (
          <div className="relative mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
            {g.prizes.map((p) => (
              <div key={p.symbol} className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-1.5">
                <span className="flex items-center gap-0.5">
                  <Symbol s={p.symbol} size="text-lg" /><Symbol s={p.symbol} size="text-lg" /><Symbol s={p.symbol} size="text-lg" />
                </span>
                <span className="text-sm font-extrabold text-emerald-400">{p.points.toLocaleString()} pts</span>
              </div>
            ))}
          </div>
        )}

        {/* the 3 × 9 grid */}
        <div className="relative mx-auto mt-6 grid max-w-[760px] grid-cols-9 gap-1.5 sm:gap-2.5">
          {Array.from({ length: g?.tiles ?? 27 }, (_, i) => {
            const s = picked.get(i);
            const win = done && play!.status === "won" && s;
            return (
              <button
                key={i}
                type="button"
                disabled={!playing || busy || !!s}
                onClick={() => send({ action: "pick", tile: i })}
                aria-label={s ? NAMES[s] : `Square ${i + 1}`}
                className={`fd-tile group relative aspect-square rounded-md sm:rounded-lg ${s ? "fd-tile-open" : ""} ${win ? "fd-tile-win" : ""} ${
                  playing && !s ? "cursor-pointer hover:-translate-y-0.5 hover:border-brand-400/80" : ""
                } ${!playing && !s ? "opacity-60" : ""}`}
              >
                {s ? (
                  <span className="fd-flip absolute inset-0 flex items-center justify-center"><Symbol s={s} /></span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/credit-mark.png" alt="" className="absolute inset-0 m-auto h-1/2 w-1/2 opacity-[0.18] transition group-hover:opacity-40" />
                )}
              </button>
            );
          })}
        </div>

        {/* status / actions */}
        <div className="relative mx-auto mt-6 max-w-md">
          {err && <p className="mb-3 text-sm font-semibold text-red-400">{err}</p>}
          {!g ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : playing ? (
            <p className="text-base font-bold text-ink">
              Flip <span className="text-brand-300">{left}</span> more square{left === 1 ? "" : "s"}
            </p>
          ) : done ? (
            <div>
              {play!.status === "won" ? (
                <>
                  <p className="text-3xl font-extrabold text-emerald-400">+{play!.prize.toLocaleString()} points!</p>
                  <p className="mt-1 text-sm text-gray-400">Three of a kind. The points are in your balance.</p>
                </>
              ) : (
                <>
                  <p className="text-xl font-extrabold text-ink">No match this time</p>
                  <p className="mt-1 text-sm text-gray-400">The credit was used.</p>
                </>
              )}
              {g.credits > 0 ? (
                <button disabled={busy} onClick={() => send({ action: "start" })} className="fd-cta mt-5 inline-flex flex-col items-center rounded-xl px-8 py-3 disabled:opacity-60">
                  <span className="text-lg font-extrabold uppercase tracking-wide">Play again</span>
                  <span className="text-xs text-white/85">{g.credits.toLocaleString()} credit{g.credits === 1 ? "" : "s"} left · uses 1</span>
                </button>
              ) : (
                <>
                  <p className="mt-4 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-gray-400">
                    That was your last credit. The game is hidden until you get more FlyDollar Credits.
                  </p>
                  <Link href="/wallet" className="fd-btn mt-4 inline-block rounded-lg px-6 py-2.5 text-sm font-bold">Get more credits</Link>
                </>
              )}
            </div>
          ) : g.open ? (
            <button disabled={busy} onClick={() => send({ action: "start" })} className="fd-cta inline-flex flex-col items-center rounded-xl px-8 py-3 disabled:opacity-60">
              <span className="text-lg font-extrabold uppercase tracking-wide">Play</span>
              <span className="text-xs text-white/85">Uses 1 credit</span>
            </button>
          ) : (
            <div>
              <p className="text-base font-bold text-ink">The game is locked</p>
              <p className="mt-1 text-sm text-gray-400">{g.reason}</p>
              <Link href="/wallet" className="fd-btn mt-4 inline-block rounded-lg px-5 py-2 text-sm font-bold">Get FlyDollar Credits</Link>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
