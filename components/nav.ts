export type NavItem = { href: string; label: string };

/** Tabs shown under the header. Signed-out visitors see the public set. */
export const GUEST_NAV: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/#how", label: "How It Works" },
  { href: "/signup?to=surveys", label: "Surveys" },
  { href: "/signup?to=offers", label: "Offers" },
  { href: "/#rewards", label: "Rewards" },
  { href: "/#faq", label: "FAQ" },
];
export const USER_NAV: NavItem[] = [
  { href: "/home", label: "Earn" },
  { href: "/wallet", label: "Cash Out" },
  { href: "/chat", label: "Chat" },
  { href: "/profile", label: "Profile" },
];
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Admin" },
  { href: "/chat", label: "Chat" },
];
