"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { FILE_MAX, SUPPORT_MAX } from "@/lib/supportLimits";
import { SendButton } from "./ChatPanel";

type Msg = { id: number; from_staff: boolean; body: string; created_at: string; file: { id: number; name: string; mime: string; size: number } | null };

const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Makes photos smaller before sending (this also removes the place they were taken). GIFs, PDFs and small pictures stay as they are. */
async function shrink(f: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || (f.type !== "image/jpeg" && f.size < 1_500_000)) return f;
  try {
    const img = await createImageBitmap(f);
    const k = Math.min(1, 2000 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.86));
    return out ? new File([out], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
  } catch {
    return f;
  }
}

/**
 * A support conversation: messages, files, "is typing" and the message box. `path` is its API address, `other` the name of
 * the other side, `staff` = used by the admin. It only asks for news while `active`.
 */
export default function SupportThread({ path, other, staff = false, active = true, intro, onSent }: {
  path: string; other: string; staff?: boolean; active?: boolean; intro?: React.ReactNode; onSent?: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef(0);
  const told = useRef(0); // when we last said "I'm typing"
  const box = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const stick = useRef(true);

  const poll = useCallback(async () => {
    if (document.hidden && last.current) return;
    try {
      const d = await api<{ messages: Msg[]; typing: boolean }>(`${path}?after=${last.current}`);
      setTyping(d.typing);
      if (!d.messages.length) return;
      last.current = Math.max(last.current, d.messages[d.messages.length - 1].id);
      setMsgs((old) => [...old, ...d.messages.filter((m) => !old.some((o) => o.id === m.id))]);
    } catch { /* try again on the next tick */ }
  }, [path]);
  useEffect(() => {
    if (!active) return;
    poll();
    const t = setInterval(poll, 2500);
    return () => clearInterval(t);
  }, [poll, active]);
  const down = () => { if (box.current && stick.current) box.current.scrollTop = box.current.scrollHeight; };
  useEffect(down, [msgs, typing, active]);

  const write = (v: string) => {
    setText(v);
    if (v.trim() && Date.now() - told.current > 2500) {
      told.current = Date.now();
      api(`${path}/typing`, { method: "POST" }).catch(() => {});
    }
  };

  const attach = async (f?: File | null) => {
    if (picker.current) picker.current.value = "";
    if (!f) return;
    setErr("");
    if (!/^image\/(jpeg|png|webp|gif)$|^application\/pdf$/.test(f.type)) return setErr("You can send pictures (JPG, PNG, WebP, GIF) and PDF files.");
    const small = await shrink(f);
    if (small.size > FILE_MAX) return setErr(`Files can be up to ${FILE_MAX / 1024 / 1024} MB.`);
    setFile(small);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && !file) || busy) return;
    setBusy(true);
    setErr("");
    try {
      if (file) {
        const form = new FormData();
        form.append("body", text);
        form.append("file", file);
        const r = await fetch(path, { method: "POST", body: form });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "The file couldn't be sent. Please try again.");
      } else await api(path, { body: { body: text } });
      setText("");
      setFile(null);
      told.current = 0;
      stick.current = true;
      await poll();
      onSent?.();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        ref={box} aria-live="polite"
        onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}
        className="fd-scroll min-h-[180px] flex-[1_1_0px] overflow-y-auto px-3.5 py-3"
      >
        {intro}
        <div className="flex flex-col gap-2">
          {msgs.map((m) => {
            const mine = m.from_staff === staff;
            return (
              <div key={m.id} title={new Date(m.created_at).toLocaleString()} className={`max-w-[88%] whitespace-pre-wrap break-words rounded-[16px] px-3 py-[7px] ${mine ? "self-end rounded-br-[5px] bg-brand-600 text-[#E6EDFF]" : "self-start rounded-tl-[5px] bg-[#22305C]"}`}>
                {!mine && <b className="block text-[12px] text-brand-400">{staff ? other : "BNDBUX support"}</b>}
                {m.body}
                {m.file && <Attachment file={m.file} onLoad={down} />}
              </div>
            );
          })}
        </div>
      </div>
      {typing && <p role="status" className="truncate px-3.5 pb-2 text-[13px] text-gold">{other} is typing…</p>}
      {err && <p role="alert" className="px-3.5 pb-2 text-red-300">{err}</p>}
      {file && (
        <p className="flex items-center gap-2 border-t border-line px-3.5 py-2 text-[13px]">
          <ClipIcon className="h-4 w-4 shrink-0 text-gold" />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <span className="shrink-0 text-gray-600">{size(file.size)}</span>
          <button type="button" onClick={() => setFile(null)} className="shrink-0 text-gray-600 hover:text-gold">Remove</button>
        </p>
      )}
      <form onSubmit={send} className="mx-3 mb-3 mt-1 flex items-center rounded-full border border-line bg-deep pr-1 transition-colors focus-within:border-field">
        <input ref={picker} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" aria-label="File" onChange={(e) => attach(e.target.files?.[0])} />
        <button type="button" onClick={() => picker.current?.click()} title="Send a picture or PDF" aria-label="Send a picture or PDF" className="flex w-11 shrink-0 items-center justify-center text-gray-600 transition-colors hover:text-gold">
          <ClipIcon className="h-[19px] w-[19px]" />
        </button>
        <input
          value={text} onChange={(e) => write(e.target.value)} maxLength={SUPPORT_MAX}
          onPaste={(e) => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); attach(f); } }}
          aria-label={staff ? "Your reply" : "Write to support"} placeholder={staff ? "Your reply" : "Write to support"}
          className="h-11 min-w-0 flex-1 bg-transparent pr-2 text-[16px] text-ink outline-none md:text-[14px]"
        />
        <SendButton disabled={busy || (!text.trim() && !file)} />
      </form>
    </>
  );
}

const ClipIcon = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m20.500 11.500-8.300 8.300a5.200 5.200 0 0 1-7.400-7.400l8.600-8.600a3.500 3.500 0 0 1 5 5l-8.600 8.500a1.750 1.750 0 0 1-2.500-2.500l7.900-7.800" /></svg>
);

function Attachment({ file, onLoad }: { file: NonNullable<Msg["file"]>; onLoad: () => void }) {
  const url = `/api/support/files/${file.id}`;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-[13px] hover:underline">
      {file.mime.startsWith("image/") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={file.name} onLoad={onLoad} className="max-h-[220px] max-w-full rounded-[4px] object-contain" />
      ) : (
        <span className="flex items-center gap-1.5 text-gold"><ClipIcon className="h-4 w-4 shrink-0" /><span className="min-w-0 break-all">{file.name}</span><span className="shrink-0 text-gray-700">{size(file.size)}</span></span>
      )}
    </a>
  );
}
