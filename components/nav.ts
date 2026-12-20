export type NavItem = { href: string; label: string };

/** Tabs shown under the header. Signed-out visitors see the public set. */
export const GUEST_NAV: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/home", label: "Tasks" },
  { href: "/wallet", label: "Cash Out" },
];
export const USER_NAV: NavItem[] = [
  { href: "/home", label: "Home" },
  { href: "/wallet", label: "Cash Out" },
  { href: "/profile", label: "Profile" },
];
export const ADMIN_NAV: NavItem[] = [{ href: "/admin", label: "Admin" }];
