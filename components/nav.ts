export type NavItem = { href: string; label: string; icon: string };

/** Menu items (blue bar on larger screens, bottom bar on phones). `icon` names come from NavIcon. */
export const GUEST_NAV: NavItem[] = [
  { href: "/index.cgi", label: "Home", icon: "home" },
  { href: "/signup.cgi?to=surveys", label: "Earn", icon: "earn" },
  { href: "/signup.cgi?to=offers", label: "Offers", icon: "offers" },
  { href: "/index.cgi#rewards", label: "Payouts", icon: "cash" },
  { href: "/login.cgi", label: "Account", icon: "profile" },
];
export const USER_NAV: NavItem[] = [
  { href: "/home.cgi", label: "Home", icon: "home" },
  { href: "/home.cgi#partners", label: "Offers", icon: "offers" },
  { href: "/wallet.cgi", label: "Payouts", icon: "cash" },
  { href: "/profile.cgi", label: "Account", icon: "profile" },
];
/** Shown in the menu only while the BNDBUX Credits game is open for the user. */
export const GAME_NAV: NavItem = { href: "/game.cgi", label: "Game", icon: "game" };
export const userNav = (gameOpen: boolean): NavItem[] =>
  gameOpen ? [...USER_NAV.slice(0, 3), GAME_NAV, USER_NAV[3]] : USER_NAV;

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin.cgi", label: "Admin", icon: "admin" },
];

/** Is this menu item the page being shown (`path` comes from usePath)? Links to a section or with a query are never "current". */
export const isActive = (href: string, path: string) => {
  if (/[#?]/.test(href)) return false;
  const page = href.replace(/\.cgi$/, "");
  return page === "/index" ? path === "/" : path === page || (page === "/home" && path.startsWith("/earn/"));
};
