"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";
import GlossIcon from "./GlossIcon";
import { closeDock, toggleDock, useDock } from "./chat/dock";
import { isActive, type NavItem } from "./nav";

/** Look of one button in the menu down the left side (also used by the admin menu). */
export const sideLook = (on: boolean) => `flex h-[46px] w-full items-center gap-3 px-3 text-left font-head text-[14px] uppercase leading-tight ${on ? "gl-side-on" : "gl-side"}`;
export const SideInside = ({ icon, label }: { icon: string; label: string }) => (
  <>
    <GlossIcon name={icon} className="h-[26px] w-[26px]" />
    <span className="min-w-0 flex-1">{label}</span>
  </>
);

/** The menu: a column of buttons down the left side on computers, tabs at the bottom of the screen on phones. */
export default function NavTabs({ items, phone = false }: { items: NavItem[]; phone?: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const chat = useDock().open;
  const look = (on: boolean) => (phone ? `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 pb-1 pt-1.5 font-head text-[12px] text-white ${on ? "gl-tab-on" : "gl-tab"}` : sideLook(on));
  const inside = (icon: string, label: string) => phone ? (
    <>
      <GlossIcon name={icon} className="h-[27px] w-[27px]" />
      <span className="w-full truncate text-center leading-[18px]">{label}</span>
    </>
  ) : <SideInside icon={icon} label={label} />;
  return (
    <>
      {items.map((it, i) => {
        const on = isActive(it.href, pathname) && !(phone && chat); // on phones the chat covers the page
        return (
          <React.Fragment key={it.href}>
            <Link href={it.href} onClick={phone ? closeDock : undefined} aria-current={on ? "page" : undefined} className={look(on)}>{inside(it.icon, it.label)}</Link>
            {user && i === Math.min(1, items.length - 1) && (
              <button type="button" onClick={toggleDock} aria-expanded={chat} className={look(phone && chat)}>{inside("chat", "Chat")}</button>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
}
