import { useSyncExternalStore } from "react";

/** State of the chat on the right side of the site. `pinned` = stays open when the mouse leaves. */
type Dock = { open: boolean; pinned: boolean; side: "chat" | "support" };
const start: Dock = { open: false, pinned: false, side: "chat" };
let now = start;
const listeners = new Set<() => void>();

export function setDock(change: Partial<Dock>) {
  now = { ...now, ...change };
  listeners.forEach((f) => f());
}
export const closeDock = () => setDock({ open: false, pinned: false });
/** Open or close it by hand (tab, phone menu). */
export const toggleDock = () => (now.open && now.pinned ? closeDock() : setDock({ open: true, pinned: true }));
/** Open it at Support from anywhere (notifications, the notice of a suspended account). */
export const openSupport = () => setDock({ open: true, pinned: true, side: "support" });

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useDock = () => useSyncExternalStore(subscribe, () => now, () => start);
