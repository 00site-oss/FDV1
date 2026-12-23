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
    return <img src="/credit-mark.png" alt="FlyDollar" className="h-7 w-7 sm:h-9 sm:w-9" />;
  return <span className={`${size} leading-none`}>{EMOJI[s]}</span>;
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
    <AppShell>
      <section className="bg-surface px-4 py-10 text-center sm:px-8 sm:py-12">

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/credits-logo.png" alt="FlyDollar Credits" className="mx-auto w-full max-w-[420px]" />
        <p className="mt-5 text-[19px] text-gray-700">Flip 3 squares. Match all 3 to win points.</p>

        {g && (
          <div className="mt-5 inline-flex items-center gap-2 bg-mint-note px-4 py-2 text-[18px] text-mint-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/credit-mark.png" alt="" className="h-5 w-5" />
            <span className="font-extrabold">{g.credits.toLocaleString()}</span>
            <span className="font-medium">credit{g.credits === 1 ? "" : "s"}</span>
          </div>
        )}

        {/* prize table */}
        {g && g.prizes.length > 0 && (
          <div className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
            {g.prizes.map((p) => (
              <div key={p.symbol} className="flex items-center gap-2 bg-deep px-4 py-2">
                <span className="flex items-center gap-0.5">
                  <Symbol s={p.symbol} size="text-lg" /><Symbol s={p.symbol} size="text-lg" /><Symbol s={p.symbol} size="text-lg" />
                </span>
                <span className="text-[17px] font-bold text-mint">{p.points.toLocaleString()} pts</span>
              </div>
            ))}
          </div>
        )}

        {/* the 3 × 9 grid */}
        <div className="mx-auto mt-6 grid max-w-[760px] grid-cols-9 gap-1.5 sm:gap-2.5">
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
                className={`fd-tile group relative aspect-square ${s ? "fd-tile-open" : ""} ${win ? "fd-tile-win" : ""} ${
                  playing && !s ? "cursor-pointer hover:-translate-y-0.5 hover:border-mint" : ""
                } ${!playing && !s ? "opacity-60" : ""}`}
              >
                {s ? (
                  <span className="fd-flip absolute inset-0 flex items-center justify-center"><Symbol s={s} /></span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/credit-mark.png" alt="" className="absolute inset-0 m-auto h-1/2 w-1/2 opacity-50 transition group-hover:opacity-100" />
                )}
              </button>
            );
          })}
        </div>

        {/* status / actions */}
        <div className="mx-auto mt-6 max-w-md">
          {err && <p className="mb-3 text-[17px] font-semibold text-red-300">{err}</p>}
          {!g ? (
            <p className="text-[17px] text-gray-500">Loading…</p>
          ) : playing ? (
            <p className="text-[24px] font-bold">
              Flip <span className="text-mint">{left}</span> more square{left === 1 ? "" : "s"}
            </p>
          ) : done ? (
            <div>
              {play!.status === "won" ? (
                <>
                  <p className="text-[clamp(40px,6vw,64px)] font-extrabold leading-none tracking-[-0.04em] text-mint">+{play!.prize.toLocaleString()} points!</p>
                  <p className="mt-2 text-[17px] text-gray-700">Three of a kind. The points are in your balance.</p>
                </>
              ) : (
                <>
                  <p className="text-[32px] font-extrabold tracking-[-0.03em]">No match this time</p>
                  <p className="mt-2 text-[17px] text-gray-700">The credit was used.</p>
                </>
              )}
              {g.credits > 0 ? (
                <button disabled={busy} onClick={() => send({ action: "start" })} className="fd-btn mt-6 inline-flex flex-col items-center px-10 py-3.5 disabled:opacity-60">
                  <span className="text-[22px] font-bold leading-tight">Play again</span>
                  <span className="text-[16px]">{g.credits.toLocaleString()} credit{g.credits === 1 ? "" : "s"} left, uses 1</span>
                </button>
              ) : (
                <>
                  <p className="mt-5 text-[17px] text-gray-700">
                    That was your last credit. The game is hidden until you get more FlyDollar Credits.
                  </p>
                  <Link href="/wallet" className="fd-btn mt-5 inline-block px-7 py-3 text-[18px]">Get more credits</Link>
                </>
              )}
            </div>
          ) : g.open ? (
            <button disabled={busy} onClick={() => send({ action: "start" })} className="fd-btn inline-flex flex-col items-center px-10 py-3.5 disabled:opacity-60">
              <span className="text-[22px] font-bold leading-tight">Play</span>
              <span className="text-[16px]">Uses 1 credit</span>
            </button>
          ) : (
            <div>
              <p className="text-[24px] font-bold">The game is locked</p>
              <p className="mt-2 text-[17px] text-gray-700">{g.reason}</p>
              <Link href="/wallet" className="fd-btn mt-5 inline-block px-7 py-3 text-[18px]">Get FlyDollar Credits</Link>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
