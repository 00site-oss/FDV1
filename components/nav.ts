export type NavItem = { href: string; label: string; icon: string };

/** Menu items (left side on larger screens, bottom bar on phones). `icon` names come from GlossIcon. */
export const GUEST_NAV: NavItem[] = [
  { href: "/index.cgi", label: "Home", icon: "home" },
  { href: "/index.cgi#how", label: "How it works", icon: "how" },
  { href: "/signup.cgi?to=surveys", label: "Surveys", icon: "surveys" },
  { href: "/signup.cgi?to=offers", label: "Offers", icon: "offers" },
  { href: "/index.cgi#rewards", label: "Rewards", icon: "rewards" },
  { href: "/index.cgi#faq", label: "FAQ", icon: "faq" },
  { href: "/authenticity.cgi", label: "Authenticity", icon: "admin" },
];
export const USER_NAV: NavItem[] = [
  { href: "/home.cgi", label: "Earn", icon: "earn" },
  { href: "/wallet.cgi", label: "Cash out", icon: "cash" },
  { href: "/profile.cgi", label: "Profile", icon: "profile" },
];
/** Shown in the menu only while the FlyDollar Credits game is open for the user. */
export const GAME_NAV: NavItem = { href: "/game.cgi", label: "Game", icon: "game" };
export const userNav = (gameOpen: boolean): NavItem[] =>
  gameOpen ? [...USER_NAV.slice(0, 2), GAME_NAV, USER_NAV[2]] : USER_NAV;

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin.cgi", label: "Admin", icon: "admin" },
];

/** Is this menu item the page being shown (`path` comes from usePath)? Links to a section or with a query are never "current". */
export const isActive = (href: string, path: string) => {
  if (/[#?]/.test(href)) return false;
  const page = href.replace(/\.cgi$/, "");
  return page === "/index" ? path === "/" : path === page || (page === "/home" && path.startsWith("/earn/"));
};
