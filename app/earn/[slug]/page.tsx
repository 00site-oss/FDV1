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

  return (
    <AppShell title={w?.name ?? "Offerwall"} backHref="/home" backLabel="Back to Earn">
      {err && <p className="rounded-[10px] bg-red-500/15 px-5 py-4 text-[14px] text-red-300">{err}</p>}
      {w && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[14px] text-gray-700">
            <span>Points are added to your balance automatically after {w.name} confirms them.</span>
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
