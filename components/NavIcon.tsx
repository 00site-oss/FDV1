import React from "react";

/** Line icons for the admin menu on phones and the log in, sign up and log out buttons. They follow the text colour. */
const PATHS: Record<string, React.ReactNode> = {
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  logout: <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H10" />,
  login: <path d="M14 4h5v16h-5M10 8l4 4-4 4M14 12H4" />,
  signup: <path d="M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M19 8v6M16 11h6" />,
  admin: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

export default function NavIcon({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
