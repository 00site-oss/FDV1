"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useAuth } from "./providers/AuthProvider";

/** Log in right from the top of the page (larger screens; phones get two buttons). */
export default function LoginBar() {
  const router = useRouter();
  const { refresh } = useAuth();
  const id = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return setErr("Enter your email and password.");
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ role?: string }>("/api/auth/login", { body: { email, password } });
      await refresh();
      router.replace(r.role === "admin" ? "/admin.cgi" : "/home.cgi");
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  };
  const field = "h-[26px] w-[92px] lg:w-[118px] rounded-[3px] border border-field bg-deep px-1.5 text-[13px] text-ink outline-none focus:border-gold";
  const btn = "inline-flex h-[26px] items-center rounded-[4px] border border-field bg-gradient-to-b from-panel-on to-pine px-2.5 text-[13px] font-semibold hover:to-panel-on disabled:opacity-60";
  return (
    <>
      <div className="mb-2 flex gap-2 md:hidden">
        <Link href="/login.cgi" className={`${btn} !h-11 flex-1 justify-center !text-[15px]`}>Login</Link>
        <Link href="/signup.cgi" className={`${btn} !h-11 flex-1 justify-center !text-[15px]`}>Register</Link>
      </div>
      <div className="hidden md:block">
        <form onSubmit={submit} className="fd-panel flex items-center gap-1.5 px-2.5 lg:gap-2 py-1.5 text-[13px]">
          <label htmlFor={`${id}e`}>Email:</label>
          <input id={`${id}e`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          <label htmlFor={`${id}p`}>Password:</label>
          <input id={`${id}p`} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          <button disabled={busy} className={btn}>{busy ? "Wait…" : "Login"}</button>
          <span aria-hidden>|</span>
          <Link href="/signup.cgi" className={btn}>Register</Link>
        </form>
        {err && <p role="alert" className="mt-1 text-right text-[13px] font-semibold text-red-300">{err}</p>}
      </div>
    </>
  );
}
