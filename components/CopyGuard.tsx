"use client";

import React, { useEffect, useState } from "react";
import { lockStyle } from "@/lib/copyError";
import Dialog from "./Dialog";
import { useAuth } from "./providers/AuthProvider";
import { usePath } from "./usePath";

/**
 * The lock from lib/copyError.ts. Only the page sent by the server has it: when the browser draws the page again (it does that
 * when a text comes out differently, such as "1.000" for "1,000") the lock must not come back on the real site.
 */
export const CopyLock = () => <style id="fd-lock" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: typeof window === "undefined" ? lockStyle : "" }} />;

const MAX = 300; // characters that can be copied at once: enough for a code, an address or a chat message
const FREE = "input,textarea,select,a,code,[contenteditable]"; // the normal right-click menu stays here

/**
 * Trying to save a page, open its code or copy a lot of it shows an error window instead. Codes, addresses, links and text
 * fields work as always. The admin isn't stopped, and Terms and Privacy can be copied: members may keep them.
 */
export default function CopyGuard() {
  const { user, loading } = useAuth();
  const path = usePath();
  const [open, setOpen] = useState(false);
  const off = loading || user?.role === "admin" || path === "/terms" || path === "/privacy";

  useEffect(() => {
    if (off) return;
    const stop = (e: Event) => { e.preventDefault(); getSelection()?.removeAllRanges(); setOpen(true); };
    const within = (e: Event) => (e.target instanceof Element ? e.target.closest(FREE) : null);
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if ((mod && !e.altKey && !e.shiftKey && (k === "s" || k === "u")) || k === "f12" || (mod && (e.shiftKey || e.altKey) && ["i", "j", "c", "u"].includes(e.code.slice(3).toLowerCase()))) stop(e);
    };
    const menu = (e: MouseEvent) => {
      if (within(e)) return;
      // a long press on a phone opens this too: there only pictures are held back, without a window
      if ((e as PointerEvent).pointerType === "touch") { if (e.target instanceof HTMLImageElement) e.preventDefault(); return; }
      stop(e);
    };
    const copy = (e: ClipboardEvent) => { if (!within(e) && String(getSelection()).length > MAX) stop(e); };
    const drag = (e: DragEvent) => { if (e.target instanceof HTMLImageElement) e.preventDefault(); };
    document.addEventListener("keydown", key);
    document.addEventListener("contextmenu", menu);
    document.addEventListener("copy", copy);
    document.addEventListener("dragstart", drag);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("contextmenu", menu);
      document.removeEventListener("copy", copy);
      document.removeEventListener("dragstart", drag);
    };
  }, [off]);

  if (!open || off) return null;
  return (
    <Dialog label="Error 403" onClose={() => setOpen(false)}>
      <h2 className="text-[18px] leading-tight">Copying is not allowed</h2>
      <p className="mt-2 text-gray-700">The pages, pictures and code of FlyDollar are protected.</p>
      <button type="button" onClick={() => setOpen(false)} className="fd-btn2 mt-4 px-8 py-2 text-[15px]">OK</button>
    </Dialog>
  );
}
