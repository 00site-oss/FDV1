"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";

type Wall = { name: string; category: string; description: string; url: string };

export default function WallPage() {
  const { slug } = useParams<{ slug: string }>();
  const { refresh } = useAuth();
  const [w, setW] = useState<Wall | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Wall>(`/api/offerwalls/${slug}`).then(setW).catch((e) => setErr(e.message));
    // keep the balance in the header fresh while the user works in the wall
    const t = setInterval(refresh, 30000);
    return () => clearInterval(t);
  }, [slug, refresh]);

  // tell the server this offerwall is open, for the Completion rate
  const opened = !!w;
  useEffect(() => {
    if (!opened) return;
    const id = crypto.randomUUID();
    const tell = (closed = false) => {
      fetch(`/api/offerwalls/${slug}/visit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, closed }), keepalive: true }).catch(() => {});
    };
    const open = () => tell();
    const close = () => tell(true);
    open();
    const t = setInterval(open, 60000);
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", open); // back again with the browser's Back button
    return () => { clearInterval(t); window.removeEventListener("pagehide", close); window.removeEventListener("pageshow", open); close(); };
  }, [slug, opened]);

  return (
    <AppShell title={w?.name ?? "Offerwall"} backHref="/home" backLabel="Back to Earn">
      {err && <p className="bg-red-500/15 px-5 py-4 text-[14px] text-red-300">{err}</p>}
      {w && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[14px] text-gray-700">
            <span>Points are added to your balance automatically after {w.name} confirms them. Keep this page open until then to raise your Completion rate.</span>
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
