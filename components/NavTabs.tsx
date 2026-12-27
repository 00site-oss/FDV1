"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";
import GlossIcon from "./GlossIcon";
import { closeDock, toggleDock, useDock } from "./chat/dock";
import { isActive, type NavItem } from "./nav";

/** The menu's glossy tabs, icon over word: in the header on computers, at the bottom of the screen on phones. */
export default function NavTabs({ items, phone = false }: { items: NavItem[]; phone?: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const chat = useDock().open;
  const look = (on: boolean) => `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-white ${phone ? "pb-1 pt-1.5 font-head text-[11px] min-[380px]:text-[12px]" : "pt-1 font-head text-[12px] min-[900px]:text-[13px]"} ${on ? "gl-tab-on" : "gl-tab"}`;
  const inside = (icon: string, label: string) => (
    <>
      <GlossIcon name={icon} className="h-[27px] w-[27px] drop-shadow-[0_1px_2px_rgba(4,16,42,.5)]" />
      <span className="w-full truncate text-center leading-[18px]">{label}</span>
    </>
  );
  return (
    <>
      {items.map((it, i) => {
        const on = isActive(it.href, pathname) && !(phone && chat); // on phones the chat covers the page
        return (
          <React.Fragment key={it.href}>
            <Link href={it.href} onClick={phone ? closeDock : undefined} aria-current={on ? "page" : undefined} className={look(on)}>{inside(it.icon, it.label)}</Link>
            {user && i === Math.min(1, items.length - 1) && (
              <button type="button" onClick={toggleDock} aria-expanded={chat} className={look(chat)}>{inside("chat", "Chat")}</button>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
}
