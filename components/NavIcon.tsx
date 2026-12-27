import React from "react";

/** Line icons, 24 × 24, in the colour of the text: menu, notifications, admin sections and buttons. */
const PATHS: Record<string, React.ReactNode> = {
  home: <path d="M4 11.500 12 4l8 7.500V20h-5.500v-5h-5v5H4z" />,
  how: <path d="M9.500 18h5M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.8.600-1 1.300-1 2h-5c0-.7-.2-1.400-1-2z" />,
  surveys: <path d="M9 5H6v16h12V5h-3M9 3h6v4H9zM9 12h6M9 16h4" />,
  offers: <path d="M4 12h16v9H4zM3 8h18v4H3zM12 8v13M12 8C9 8 7 6.500 7.500 5S11 4 12 8c1-4 4-4.500 4.500-3S15 8 12 8z" />,
  rewards: <path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.500 4.500 3.700 5M16 6h3.500c0 3-1.500 4.500-3.700 5M12 14v4M8.500 20h7" />,
  faq: <><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500c0-1.500 1.100-2.500 2.600-2.500s2.500.9 2.500 2.200c0 1.900-2.600 2-2.600 4M12 16.800v.2" /></>,
  earn: <><circle cx="12" cy="12" r="9" /><path d="M14.800 9.300c-.4-1-1.400-1.600-2.700-1.600-1.600 0-2.700.8-2.700 2 0 2.900 5.500 1.500 5.500 4.500 0 1.300-1.200 2.100-2.800 2.100-1.500 0-2.600-.6-2.900-1.700M12 6v12" /></>,
  cash: <path d="M4 7.500V18a2 2 0 0 0 2 2h14V9H5.500A1.500 1.500 0 0 1 4 7.500 1.500 1.500 0 0 1 5.500 6H17V9M16 14.500h.1" />,
  chat: <path d="M4 5h16v11H9.500L5 20v-4H4z" />,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c0-4 3-6 7.500-6s7.500 2 7.500 6" /></>,
  game: <path d="M8 7h8c3 0 5 3.500 5 8 0 2-.9 3-2.200 3-2 0-2.300-3-4.300-3h-5c-2 0-2.300 3-4.300 3C3.900 18 3 17 3 15c0-4.500 2-8 5-8zM8.500 10v3M7 11.500h3M15.500 11.500h.1" />,
  admin: <path d="M12 3 20 6v6c0 5-3.500 7.700-8 9-4.500-1.300-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5" />,
  badge: <path d="M12 3 20 6v6c0 5-3.500 7.700-8 9-4.500-1.300-8-4-8-9V6zM12 8l1.200 2.500 2.800.4-2 1.900.5 2.700-2.500-1.300-2.500 1.300.5-2.700-2-1.900 2.800-.4z" />,
  coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.700 3.100 3 7 3s7-1.300 7-3V6M5 12v6c0 1.700 3.100 3 7 3s7-1.300 7-3v-6" /></>,
  paid: <><circle cx="12" cy="12" r="9" /><path d="m8 12.500 2.800 2.800L16.500 9" /></>,
  rejected: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  back: <path d="M9 7H5V3M5.500 7a8 8 0 1 1-1.400 6" />,
  log: <path d="M5 4h14v16H5zM8.500 9h7M8.500 12.500h7M8.500 16h4" />,
  bell: <path d="M12 3.500a6 6 0 0 0-6 6V14l-2 3.500h16L18 14V9.500a6 6 0 0 0-6-6zM10 20.500h4" />,
  logout: <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H10" />,
  down: <path d="m6 9 6 6 6-6" />,
};

export default function NavIcon({ name, className = "h-[22px] w-[22px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
