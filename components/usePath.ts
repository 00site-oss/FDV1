import { usePathname } from "next/navigation";

/**
 * The page being shown, without the .cgi of its address: "/wallet.cgi" is "/wallet" and "/index.cgi" is "/".
 * Addresses end in .cgi (see next.config.mjs), and on the server the same page is known by its plain name.
 */
export const usePath = () => {
  const p = usePathname().replace(/\.cgi$/, "");
  return p === "/index" ? "/" : p;
};
