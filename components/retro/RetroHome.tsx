"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AccountAlerts from "@/components/AccountAlerts";
import { amount, type Log } from "@/components/ActivityLog";
import BonusCode from "@/components/BonusCode";
import BottomNav from "@/components/BottomNav";
import CfnTag from "@/components/CfnTag";
import EarnTile, { type EarnItem } from "@/components/EarnTile";
import { LegalLinks } from "@/components/Legal";
import NotificationBell from "@/components/NotificationBell";
import { openSupport } from "@/components/chat/dock";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStats } from "@/components/useStats";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import { RANKS, type Rank } from "@/lib/rank";
import s from "./retro.module.css";

const WAYS = [
  { name: "Surveys", text: "Share your opinion and get paid for it.", surveys: true, from: "#5AA0E6", to: "#1C5FAE", d: "M9 4H5v17h14V4h-4M9 2.5h6v4H9zM9 12h6M9 16h4" },
  { name: "Apps", text: "Try new apps and earn points.", from: "#F7A73C", to: "#CC6A08", d: "M7 2.5h10v19H7zM11 18h2" },
  { name: "Games", text: "Play games and earn while you do it.", from: "#B07BDD", to: "#6C35A0", d: "M7 7h10a5 5 0 0 1 5 5v1a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5v-1a5 5 0 0 1 5-5zM8 10.500v4M6 12.500h4M16 12.500h.01" },
  { name: "Quick Tasks", text: "Short jobs for your spare minutes.", from: "#EE6A6F", to: "#B01C22", d: "M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.770-3.770a6 6 0 0 1-7.940 7.940l-6.910 6.910a2.120 2.120 0 0 1-3-3l6.910-6.910a6 6 0 0 1 7.940-7.940z" },
];

const pts = (n: number) => `${Math.floor(n).toLocaleString()} points`;
const wallHref = (w: EarnItem) => `/earn/${w.slug}.cgi`;

/** A line of the activity log as "who did what" and the amount. Names come from the API, which hides the private ones. */
function activity(l: Log) {
  const who = l.me ? "You" : l.name;
  if (l.type === "earned") return { text: `${who} earned`, value: pts(l.points) };
  if (l.type === "chargeback") return { text: `${l.what} chargeback`, value: `−${pts(l.points)}` };
  return { text: l.pending ? "Your pending cash-out" : `${who} cashed out`, value: amount(l) };
}

/** The Earn page for members, in its own 2009-style frame (every other page uses Shell). */
export default function RetroHome() {
  const { user, points, banned, refresh, logout, gameOpen, credits } = useAuth();
  const router = useRouter();
  const min = useStats()?.minCashout;
  const [walls, setWalls] = useState<EarnItem[] | null>(null);
  const [rank, setRank] = useState<Rank | null>(null);
  const [logs, setLogs] = useState<Log[] | null>(null);

  useEffect(() => {
    refresh();
    api<{ offerwalls: EarnItem[] }>("/api/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => setWalls([]));
    api<{ rank: Rank }>("/api/profile").then((d) => setRank(d.rank)).catch(() => {});
  }, [refresh]);

  useEffect(() => {
    let live = true;
    const load = () => !document.hidden && api<{ logs: Log[] }>("/api/logs?show=all").then((d) => live && setLogs(d.logs)).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    return () => { live = false; clearInterval(t); };
  }, []);

  if (!user) return null;
  const name = user.name || user.email.split("@")[0];
  const sorted = [...(walls ?? [])].sort((a, b) => Number(b.category === "surveys") - Number(a.category === "surveys"));
  const open = sorted.filter((w) => !w.paused && !w.locked);
  const surveys = open.filter((w) => w.category === "surveys");
  const offers = open.filter((w) => w.category !== "surveys");
  // straight to the partner when there is only one, otherwise to the list to pick from
  const to = (list: EarnItem[]) => (list.length === 1 ? wallHref(list[0]) : "#partners");
  const featured = offers.find((w) => w.is_new) ?? offers[0];
  const left = min === undefined ? 0 : Math.ceil(min - points);
  const latest = logs?.[0] && activity(logs[0]);
  const out = async () => {
    await logout();
    router.push("/index.cgi");
  };

  return (
    <>
      <div className={s.page}>
        {/* eslint-disable @next/next/no-img-element */}
        <img src="/retro/background.svg" alt="" className={s.bgTop} />
        <img src="/retro/background.svg" alt="" className={s.bgBottom} />
        <div className={s.wrap}>
          <header>
            <div className={s.top}>
              <div className={s.head}>
                <Link href="/home.cgi" aria-label="FlyDollar home"><img src="/retro/logo.svg" alt="" width={1485} height={250} className={s.logo} /></Link>
                <div className={s.util}>
                  Welcome back, <b>{name}</b>!<br />
                  <NotificationBell text className={s.gold} />
                  <span className={s.sep}>|</span>
                  <Link href="/wallet.cgi" className={s.gold}>{pts(points)}</Link>
                  <span className={s.sep}>|</span>
                  <button type="button" onClick={out} className={s.gold}>Log Out</button>
                </div>
              </div>
              <nav aria-label="Main" className={s.tabs}>
                <Link href="/home.cgi" aria-current="page" className={s.tab}>Home</Link>
                <Link href="/profile.cgi" className={s.tab}>Score</Link>
                <Link href="/profile.cgi" className={s.tab}>Rank</Link>
                <button type="button" onClick={openSupport} className={s.tab}>Contact</button>
              </nav>
            </div>
            <div className={s.live}>
              <b>LIVE:</b> {latest ? <>{latest.text} <b>{latest.value}</b></> : logs && "Nothing here yet."}
            </div>
          </header>

          <div className={s.alerts}><AccountAlerts /></div>

          <main className={s.cols}>
            <div className={s.main}>
              <section aria-label="Fun Survey" className={s.hero}>
                <svg viewBox="0 0 660 220" preserveAspectRatio="none" aria-hidden className={s.shine}>
                  <defs><linearGradient id="retro-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".26" /><stop offset="1" stopColor="#fff" stopOpacity=".04" /></linearGradient></defs>
                  <path d="M0 0H660V26Q400 30 0 74Z" fill="url(#retro-shine)" />
                </svg>
                <div className={s.heroText}>
                  <h1>Fun Survey</h1>
                  <p>Your spare minutes, paid!</p>
                  <div className={s.pills}>
                    <span>1,000 points = <b>$1</b></span>
                    {min !== undefined && <span>Cash out from <b>{pts(min)}</b></span>}
                  </div>
                  <Link href={to(surveys)} className={`${s.btn} ${s.big}`}>Start Survey »</Link>
                </div>
                <img src="/retro/survey.svg" alt="" width={270} height={200} className={s.art} />
              </section>

              <section className={s.panel}>
                <h2>Ways to Earn</h2>
                {WAYS.map((w) => {
                  const href = to(w.surveys ? surveys : offers);
                  return (
                    <div key={w.name} className={s.way}>
                      <span aria-hidden className={s.icon} style={{ borderColor: w.to, background: `linear-gradient(${w.from}, ${w.to})` }}>
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={w.d} /></svg>
                      </span>
                      <div><Link href={href} className={s.title}>{w.name}</Link><br />{w.text}</div>
                      <Link href={href} aria-label={`Earn now with ${w.name}`} className={s.btn}>Earn Now</Link>
                    </div>
                  );
                })}
              </section>

              <section id="partners" className={`${s.panel} ${s.partners}`}>
                <h2>Survey &amp; Offer Partners</h2>
                <div className={s.body}>
                  {walls === null ? (
                    <div aria-label="Loading" className="h-[124px] animate-pulse rounded-[12px] bg-panel-on" />
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                      {open.map((w) => <EarnTile key={w.slug} w={w} href={wallHref(w)} />)}
                      {gameOpen && !banned && (
                        <EarnTile w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", logo: "/credits-logo.png", is_new: credits > 0 }} href="/game.cgi" caption="Play the game" />
                      )}
                      <BonusCode disabled={banned} />
                      {sorted.filter((w) => !w.paused && w.locked).map((w) => <EarnTile key={w.slug} w={w} />)}
                      {sorted.filter((w) => w.paused).map((w) => <EarnTile key={w.slug} w={w} />)}
                    </div>
                  )}
                  {walls?.length === 0 && <p className={s.note}>No surveys or offers are available yet. Check back soon.</p>}
                  {min !== undefined && <p className={s.note}>{left > 0 ? `You need ${left.toLocaleString()} more points to cash out.` : <Link href="/wallet.cgi">You can cash out now.</Link>}</p>}
                  <p className={s.note}>Some partners take a few minutes or longer to confirm. Points can be taken back if a partner reverses an offer.</p>
                </div>
              </section>
            </div>

            <aside className={s.side}>
              <section className={s.panel}>
                <h2>My Account</h2>
                <div className={s.body}>
                  <div className={s.who}>
                    <span aria-hidden className={s.avatar}><span><svg width="38" height="38" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="9" r="4.5" /><path d="M3 24c0-6 4-9 9-9s9 3 9 9z" /></svg></span></span>
                    <div><b>{name}</b><Link href="/profile.cgi" className={s.link}>My profile</Link> | <Link href="/wallet.cgi" className={s.link}>Cash out</Link></div>
                  </div>
                  <div className={s.row}><span>Balance</span><b className={s.money}>{pts(points)}</b></div>
                  <div className={s.row}><span>Score</span><b>{rank ? rank.score : "…"}</b></div>
                  <div className={s.row}><span>Rank</span><b>{rank ? RANKS[rank.tier - 1]?.name ?? "Not ranked yet" : "…"}</b></div>
                </div>
              </section>

              <section className={s.panel}>
                <h2>Live Activity</h2>
                <div className={s.body}>
                  {logs?.length === 0 && "Nothing here yet."}
                  {logs?.slice(0, 3).map((l) => {
                    const a = activity(l);
                    return <div key={l.id} title={timeAgo(l.at)} className={s.row}><span>{a.text}</span><b>{a.value}</b></div>;
                  })}
                </div>
              </section>

              {featured && (
                <section className={s.panel}>
                  <h2>Featured Offer</h2>
                  <div className={`${s.body} ${s.offer}`}>
                    <svg viewBox="0 0 24 24" width="64" height="64" aria-hidden className="shrink-0">
                      <defs><linearGradient id="retro-star" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE97A" /><stop offset="1" stopColor="#F39A0B" /></linearGradient></defs>
                      <path d="M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.600 6.800-.8z" fill="url(#retro-star)" stroke="#B86E00" strokeWidth=".7" />
                    </svg>
                    <div><b>{featured.name}</b><br />{featured.description && <>{featured.description}<br /></>}<Link href={wallHref(featured)} className={s.link}>See this offer</Link></div>
                  </div>
                </section>
              )}
            </aside>
          </main>

          <footer className={s.footer}>
            <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-4">
              <Link href="/home.cgi" className={s.gold}>Home</Link>
              <Link href={to(surveys)} className={s.gold}>Surveys</Link>
              <Link href={to(offers)} className={s.gold}>Offers</Link>
              <Link href="/wallet.cgi" className={s.gold}>Cash Out</Link>
              <button type="button" onClick={openSupport} className={s.gold}>Contact</button>
              <Link href="/authenticity.cgi" className={s.gold}>Authenticity</Link>
              <LegalLinks className={s.gold} />
            </nav>
            <p>Copyright © {new Date().getFullYear()} FlyDollar. For ages 18 and over.</p>
            <CfnTag />
          </footer>
        </div>
      </div>
      <BottomNav />
    </>
  );
}
