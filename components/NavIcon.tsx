import React from "react";

/** Line icons for the menus. They follow the text colour. */
const PATHS: Record<string, React.ReactNode> = {
  home: <path d="M3.500 11.500 12 4l8.500 7.500M6 10v10h4.500v-6h3v6H18V10" />,
  earn: <path d="M9 4c3.300 0 6 1.100 6 2.500S12.300 9 9 9 3 7.900 3 6.500 5.700 4 9 4zM3 6.500v9C3 16.900 5.700 18 9 18M3 11c0 1.400 2.700 2.500 6 2.500M15 11c3.300 0 6 1.100 6 2.500S18.300 16 15 16s-6-1.100-6-2.500 2.700-2.500 6-2.500zM9 13.500v4C9 18.900 11.700 20 15 20s6-1.100 6-2.500v-4" />,
  offers: <path d="M3.500 3.500h8l9 9-8 8-9-9zM8 8h.01" />,
  cash: <path d="M3 6h18v12H3zM12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600zM6 12h.01M18 12h.01" />,
  profile: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c0-4 3.500-6 8-6s8 2 8 6" />,
  game: <path d="M7 7h10a5 5 0 0 1 0 11H7A5 5 0 0 1 7 7zM8 10.500v4M6 12.500h4M16 12.500h.01" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  admin: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

export default function NavIcon({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
