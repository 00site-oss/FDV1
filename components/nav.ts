export type NavItem = { href: string; label: string; icon: string };

/** Menu items (top bar on larger screens, bottom bar on phones). `icon` names come from NavIcon. */
export const GUEST_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/#how", label: "How it works", icon: "how" },
  { href: "/signup?to=surveys", label: "Surveys", icon: "surveys" },
  { href: "/signup?to=offers", label: "Offers", icon: "offers" },
  { href: "/#rewards", label: "Rewards", icon: "rewards" },
  { href: "/#faq", label: "FAQ", icon: "faq" },
];
export const USER_NAV: NavItem[] = [
  { href: "/home", label: "Earn", icon: "earn" },
  { href: "/wallet", label: "Cash out", icon: "cash" },
  { href: "/chat", label: "Chat", icon: "chat" },
  { href: "/profile", label: "Profile", icon: "profile" },
];
/** Shown in the menu only while the FlyDollar Credits game is open for the user. */
export const GAME_NAV: NavItem = { href: "/game", label: "Game", icon: "game" };
export const userNav = (gameOpen: boolean): NavItem[] =>
  gameOpen ? [...USER_NAV.slice(0, 3), GAME_NAV, USER_NAV[3]] : USER_NAV;

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Admin", icon: "admin" },
  { href: "/chat", label: "Chat", icon: "chat" },
];

/** Is this menu item the page being shown? Links to a section or with a query are never "current". */
export const isActive = (href: string, pathname: string) =>
  href === "/"
    ? pathname === "/"
    : !/[#?]/.test(href) && (pathname === href || pathname.startsWith(href + "/") || (href === "/home" && pathname.startsWith("/earn/")));
