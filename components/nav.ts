export type NavItem = { href: string; label: string; icon: string };

/** Menu items (top bar on larger screens, bottom bar on phones). `icon` names come from NavIcon. */
export const GUEST_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/#how", label: "How It Works", icon: "how" },
  { href: "/signup?to=surveys", label: "Surveys", icon: "surveys" },
  { href: "/signup?to=offers", label: "Offers", icon: "offers" },
  { href: "/#rewards", label: "Rewards", icon: "rewards" },
  { href: "/#faq", label: "FAQ", icon: "faq" },
];
export const USER_NAV: NavItem[] = [
  { href: "/home", label: "Earn", icon: "earn" },
  { href: "/wallet", label: "Cash Out", icon: "cash" },
  { href: "/chat", label: "Chat", icon: "chat" },
  { href: "/profile", label: "Profile", icon: "profile" },
];
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Admin", icon: "admin" },
  { href: "/chat", label: "Chat", icon: "chat" },
];
