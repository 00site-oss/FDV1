"use client";

import React, { useState } from "react";
import { api } from "@/lib/client";

export default function SuspensionBanner({ suspended, appealPending = false }: { suspended: boolean; appealPending?: boolean }) {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  if (!suspended) return null;

  const submit = async () => {
    setErr("");
    try {
      await api("/api/appeal", { method: "POST", body: { message } });
      setSent(true);
    } catch (e: any) {
      setErr(e.message || "Failed to send");
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-red-500/40 bg-red-950/40 p-5">
      <h3 className="text-lg font-semibold text-red-300">Account suspended</h3>
      <p className="mt-1 text-sm text-red-200/80">
        Your Account Score reached 0 (10 days without opening the app or without 2 correct tasks). You can&apos;t
        start tasks until an admin approves your appeal — approval restarts your Account Score at 100.
      </p>
      {sent || appealPending ? (
        <p className="mt-3 text-sm text-emerald-300">Appeal submitted. An admin will review it soon.</p>
      ) : (
        <div className="mt-4">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Explain why you missed those days and why your account should be restored…"
            className="w-full rounded-xl border border-red-500/30 bg-black/20 p-3 text-sm text-ink outline-none focus:border-red-400"
            rows={4}
          />
          {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
          <button
            onClick={submit}
            disabled={message.trim().length < 10}
            className="mt-3 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            Submit appeal
          </button>
        </div>
      )}
    </div>
  );
}
