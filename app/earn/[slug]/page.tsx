"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";

type Wall = { name: string; category: string; description: string; url: string };

export default function WallPage() {
  const { slug } = useParams<{ slug: string }>();
  const { refresh, waits } = useAuth();
  const [w, setW] = useState<Wall | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Wall>(`/api/offerwalls/${slug}`).then(setW).catch((e) => setErr(e.message));
    // keep the balance in the header fresh while the user works in the wall
    const t = setInterval(refresh, 30000);
    return () => clearInterval(t);
  }, [slug, refresh]);

  // tell the server this offerwall is open, and whether the member went back, for the Completion rate
  const opened = !!w;
  const back = useRef(false); // went back with the button or the browser
  useEffect(() => {
    if (!opened) return;
    const id = crypto.randomUUID();
    back.current = false;
    const tell = (closed = false) =>
      fetch(`/api/offerwalls/${slug}/visit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, closed, back: closed && back.current }), keepalive: true }).catch(() => {});
    let sent: Promise<unknown> = tell();
    const open = () => { sent = tell(); };
    const close = () => tell(true);
    const pressedBack = () => { back.current = true; };
    const t = setInterval(open, 60000);
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", open); // the tab is shown again
    window.addEventListener("popstate", pressedBack); // the browser's back button
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pageshow", open);
      // On "back" this page is taken away before pressedBack runs, so wait for it. And close after the page
      // was reported open, or it would stay open.
      setTimeout(() => {
        window.removeEventListener("popstate", pressedBack);
        sent.then(close).then(refresh); // the warning about the Completion rate
      }, 0);
    };
  }, [slug, opened, refresh]);

  return (
    <AppShell title={w?.name ?? "Offerwall"} backHref="/home.cgi" backLabel="Back to Earn" onBack={() => { back.current = true; }}>
      {err && <p className="bg-red-500/15 px-5 py-4 text-[14px] text-red-300">{err}</p>}
      {w && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[14px] text-gray-700">
            <span>Points are added to your balance automatically after {w.name} confirms them{waits && `. Without a rank that takes ${waits} more`}. Stay on this page until then for +1% Completion rate. Going back before that is -1%.</span>
            <a href={w.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-400 hover:underline">
              Open in a new tab
            </a>
          </div>
          <iframe
            src={w.url}
            title={w.name}
            className="h-[75vh] min-h-[520px] w-full bg-deep"
            allow="clipboard-write"
          />
        </>
      )}
    </AppShell>
  );
}
