"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { fmtPts } from "@/lib/format";
import {
  ACCEPTANCE_BONUS, BLOCK, MIN_TO_CONVERT, USER_CENTS_PER_BLOCK, ADMIN_CENTS_PER_BLOCK, money,
} from "@/lib/score";

type Wallet = {
  score: number;
  breakdown: {
    correctCount: number; errorCount: number; sumCorrectPct: number; sumErrorPct: number;
    acceptance: number; formula: number; spentPoints: number;
  };
  cashCents: number;
  maxBlocks: number;
  giftCard: {
    targetCents: number; haveCents: number; neededCents: number; pointsToConvert: number; pct: number;
    fundsAvailable: boolean; fundsStatus: string; canClaim: boolean;
  };
  giveaways: {
    id: number; title: string; target_score: number; reward_cents: number;
    max_winners: number; winners: number; ends_at: string; claimed: boolean;
  }[];
  promo: { exists: boolean; redeemed: boolean };
  conversions: { id: number; points: number; user_cents: number; created_at: string }[];
  giftCards: { id: number; amount_cents: number; status: string; code: string | null; created_at: string }[];
};

const card = "rounded-2xl border border-gray-100 bg-surface p-5 shadow-card";
const btn = "rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-bg transition hover:bg-brand-700 disabled:opacity-40";
const input =
  "w-full rounded-xl border border-transparent bg-white/[0.06] px-4 py-3 text-[15px] text-ink outline-none transition placeholder:text-gray-400 focus:border-gold/70 focus:ring-4 focus:ring-gold/10";

export default function WalletPage() {
  const { refresh } = useAuth();
  const [w, setW] = useState<Wallet | null>(null);
  const [blocks, setBlocks] = useState(1);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api<Wallet>("/api/wallet");
      setW(d);
      setBlocks((b) => Math.max(1, Math.min(b, d.maxBlocks || 1)));
    } catch {
      /* AppShell handles auth */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn: () => Promise<string>) => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  if (!w) return <AppShell title="Wallet"><p className="text-sm text-gray-500">Loading…</p></AppShell>;

  const b = w.breakdown;
  const g = w.giftCard;

  return (
    <AppShell title="Wallet" subtitle="Your Overall Score, cashout and rewards">
      {msg && (
        <p className={`mb-4 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>
          {msg.text}
        </p>
      )}

      <section className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-gold/25 bg-gradient-to-b from-[#34141f] to-surface p-6 text-center shadow-soft">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-gray-500">Overall Score</p>
          <p className="mt-1 text-4xl font-bold text-ink">{fmtPts(w.score)}</p>
          <p className="mt-1 text-xs text-gray-500">Your main balance</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-surface p-6 text-center shadow-card">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-gray-500">Lifetime earnings</p>
          <p className="mt-1 text-4xl font-bold text-gold">{money(w.cashCents)}</p>
          <p className="mt-1 text-xs text-gray-500">Total earned since you joined</p>
        </div>
      </section>
      <p className="-mt-2 mb-5 rounded-xl bg-white/[0.04] px-4 py-3 text-xs leading-relaxed text-gray-500">
        ℹ️ Lifetime earnings is a running total of everything you&apos;ve earned, not your main balance, and it never
        goes down. Every $1.00 of it unlocks one $1 gift card. After you claim one, the progress bar below starts again
        toward your next $1.00.
      </p>

      {/* $1 Gift Card progress */}
      <section className={`${card} mb-5`}>
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-ink">$1 Gift Card</h2>
          <span className="text-sm font-semibold text-ink">{money(g.haveCents)} / {money(g.targetCents)}</span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-white/[0.08]" role="progressbar"
             aria-valuemin={0} aria-valuemax={g.targetCents} aria-valuenow={g.haveCents}>
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${g.pct}%` }} />
        </div>
        <p className="mt-3 text-sm text-gray-600">
          {g.neededCents > 0 ? (
            <>
              You need <b className="text-ink">{money(g.neededCents)}</b> more cash — convert about{" "}
              <b className="text-ink">{g.pointsToConvert}</b> more Overall Score points
            </>
          ) : (
            "You have $1.00 toward your gift card!"
          )}
        </p>
        <p className="mt-1 text-sm">
          Reward funds:{" "}
          <span className={g.fundsAvailable ? "font-semibold text-emerald-400" : "font-semibold text-gold"}>{g.fundsStatus}</span>
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Every $1.00 you earn unlocks a $1 gift card, paid from the reward fund. Your score and cash stay as they are.
        </p>
        <button
          disabled={busy || !g.canClaim}
          onClick={() => act(async () => (await api<{ message: string }>("/api/wallet/giftcard", { body: {} })).message)}
          className={`${btn} mt-4`}
        >
          Claim $1 gift card
        </button>
        {w.giftCards.length > 0 && (
          <ul className="mt-4 space-y-1 text-xs text-gray-500">
            {w.giftCards.map((c) => (
              <li key={c.id}>
                {new Date(c.created_at).toLocaleDateString()} · {money(c.amount_cents)} · {c.status}
                {c.code && <> · code: <span className="font-mono text-ink">{c.code}</span></>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Conversion */}
      <section className={`${card} mb-5`}>
        <h2 className="text-lg font-bold text-ink">Convert to cash</h2>
        <p className="mt-1 text-xs text-gray-500">
          Every {BLOCK} points = {money(USER_CENTS_PER_BLOCK)} for you (+{money(ADMIN_CENTS_PER_BLOCK)} goes to reward savings).
          Minimum score {MIN_TO_CONVERT}; your score can never drop to 0.
        </p>
        {w.maxBlocks === 0 ? (
          <p className="mt-3 text-sm text-gray-600">
            Keep going — you need an Overall Score above {MIN_TO_CONVERT} to convert.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <select className={`${input} w-auto`} value={blocks} onChange={(e) => setBlocks(Number(e.target.value))}>
              {Array.from({ length: Math.min(w.maxBlocks, 100) }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n * BLOCK} points → {money(n * USER_CENTS_PER_BLOCK)}</option>
              ))}
            </select>
            <button
              disabled={busy}
              onClick={() => act(async () => {
                const r = await api<{ converted: number; received: string }>("/api/wallet/convert", { body: { blocks } });
                return `Converted ${r.converted} points → you received ${r.received}.`;
              })}
              className={btn}
            >
              Convert
            </button>
          </div>
        )}
      </section>

      {/* Giveaways */}
      {w.giveaways.length > 0 && (
        <section className={`${card} mb-5`}>
          <h2 className="text-lg font-bold text-ink">Giveaways</h2>
          <div className="mt-3 space-y-3">
            {w.giveaways.map((gv) => {
              const full = gv.winners >= gv.max_winners;
              const reached = w.score >= gv.target_score;
              return (
                <div key={gv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/5 p-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">🎁 {gv.title}</p>
                    <p className="text-xs text-gray-500">
                      Reach Overall Score {fmtPts(gv.target_score)} → {money(gv.reward_cents)} · ends {new Date(gv.ends_at).toLocaleString()} ·{" "}
                      {gv.max_winners - gv.winners} left
                    </p>
                  </div>
                  <button
                    disabled={busy || gv.claimed || full || !reached}
                    onClick={() => act(async () => `You received ${(await api<{ received: string }>(`/api/giveaways/${gv.id}/claim`, { body: {} })).received}.`)}
                    className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-bg disabled:opacity-40"
                  >
                    {gv.claimed ? "Claimed" : full ? "All claimed" : reached ? "Claim" : `${fmtPts(gv.target_score - w.score)} to go`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Promocode */}
      {w.promo.exists && !w.promo.redeemed && (
        <section className={`${card} mb-5`}>
          <h2 className="text-lg font-bold text-ink">Promocode</h2>
          <div className="mt-3 flex gap-3">
            <input className={input} placeholder="Enter code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={32} />
            <button
              disabled={busy || !code.trim()}
              onClick={() => act(async () => { const r = await api<{ received: string }>("/api/wallet/promo", { body: { code } }); setCode(""); return `Code accepted — you received ${r.received}.`; })}
              className={btn}
            >
              Redeem
            </button>
          </div>
        </section>
      )}

      {/* Breakdown */}
      <section className={card}>
        <h2 className="text-lg font-bold text-ink">How your score is calculated</h2>
        <p className="mt-1 text-xs text-gray-500">
          (Correct − Errors) + (Acceptance × sum of correct %) + (sum of error %). A task is correct at 80% or more.
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm sm:grid-cols-3">
          <Stat k="Correct tasks" v={b.correctCount} />
          <Stat k="Error tasks" v={b.errorCount} />
          <Stat k={`Acceptance (${ACCEPTANCE_BONUS} once)`} v={b.acceptance} />
          <Stat k="Sum of correct %" v={fmtPts(b.sumCorrectPct)} />
          <Stat k="Sum of error %" v={fmtPts(b.sumErrorPct)} />
          <Stat k="Formula result" v={fmtPts(b.formula)} />
          <Stat k="Points used" v={`−${fmtPts(b.spentPoints)}`} />
          <Stat k="Overall Score" v={fmtPts(w.score)} />
        </dl>
        {b.acceptance === 0 && (
          <p className="mt-3 text-xs text-gold">Accept your first task to unlock the ×{ACCEPTANCE_BONUS} Acceptance bonus.</p>
        )}
      </section>
    </AppShell>
  );
}

function Stat({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{k}</dt>
      <dd className="font-semibold text-ink">{v}</dd>
    </div>
  );
}
