/** Which side of the panel is open, and a way to switch it to Support from anywhere. */
export type Side = "chat" | "support";
export const SUPPORT_EVENT = "fd-open-support";
export const panel: { side: Side } = { side: "chat" }; // keeps the side while moving between pages

export function openSupport() {
  panel.side = "support";
  window.dispatchEvent(new Event(SUPPORT_EVENT));
}
