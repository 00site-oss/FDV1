import React from "react";

type P = React.SVGProps<SVGSVGElement>;

export const Coin = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" {...p}>
    <circle cx="12" cy="12" r="9" fill="url(#g1)" stroke="#c9a24a" strokeWidth="1.5" />
    <circle cx="12" cy="12" r="6" fill="#f6e3b0" opacity=".7" />
    <defs>
      <linearGradient id="g1" x1="3" y1="3" x2="21" y2="21">
        <stop stopColor="#f3d27a" />
        <stop offset="1" stopColor="#b8862f" />
      </linearGradient>
    </defs>
  </svg>
);

export const HomeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
    <path d="M3 10.5 12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 9.5V21h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.5 21v-6h5v6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const EarnIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
    <path d="M12 3v18M7 8c0-2 2.2-3 5-3s5 1 5 3-2.2 3-5 3-5 1-5 3 2.2 3 5 3 5-1 5-3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const WalletIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
    <rect x="3" y="6" width="18" height="13" rx="2.5" />
    <path d="M3 9.5h18" />
    <circle cx="17" cy="14" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

export const LogoutIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" strokeLinecap="round" />
    <path d="M10 8l4 4-4 4M14 12H4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MailIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const LockIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" {...p}>
    <rect x="5" y="10" width="14" height="10" rx="2.2" />
    <path d="M8 10V8a4 4 0 0 1 8 0v2" strokeLinecap="round" />
  </svg>
);

export const EyeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);

export const EyeOffIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" {...p}>
    <path d="M3 3l18 18" strokeLinecap="round" />
    <path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.7M6.4 6.8C4 8.6 2.5 12 2.5 12S6 18 12 18c1.3 0 2.5-.3 3.6-.7" strokeLinecap="round" />
  </svg>
);

export const ArrowLeft = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CheckSquare = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" {...p}>
    <rect x="3" y="3" width="18" height="18" rx="4" fill="#d4af61" />
    <path d="m7.5 12.2 3 3 6-6.5" stroke="#220b13" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SurveyClipboard = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#d4af61" strokeWidth="1.6" {...p}>
    <rect x="5" y="4" width="14" height="17" rx="2.5" />
    <rect x="9" y="2.5" width="6" height="3.5" rx="1.2" fill="#3a1824" />
    <path d="M8.5 10.5h7M8.5 14h7M8.5 17.5h4" strokeLinecap="round" />
  </svg>
);

/* Partner offer illustrations */
export const BankIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <rect x="10" y="60" width="76" height="6" rx="2" fill="#5e2e3e" />
    <path d="M48 14 86 36H10L48 14Z" fill="#4a2230" stroke="#d4af61" strokeWidth="2" />
    <rect x="20" y="38" width="8" height="20" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <rect x="36" y="38" width="8" height="20" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <rect x="52" y="38" width="8" height="20" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <rect x="68" y="38" width="8" height="20" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <circle cx="76" cy="60" r="11" fill="#d4af61" />
    <path d="m71 60 3.4 3.4L81 57" stroke="#220b13" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PiggyIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <ellipse cx="46" cy="48" rx="30" ry="20" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <path d="M22 48a24 24 0 0 1 14-20" stroke="#d4af61" strokeWidth="2" />
    <rect x="64" y="42" width="12" height="10" rx="4" fill="#4a2230" stroke="#d4af61" strokeWidth="2" />
    <circle cx="42" cy="42" r="2.4" fill="#d4af61" />
    <path d="M30 64v6M58 64v6" stroke="#d4af61" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="52" cy="18" r="7" fill="#f3d27a" stroke="#c9a24a" strokeWidth="1.5" />
    <circle cx="66" cy="24" r="5" fill="#f3d27a" stroke="#c9a24a" strokeWidth="1.5" />
  </svg>
);

export const PhoneIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <rect x="30" y="6" width="34" height="62" rx="7" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <rect x="37" y="16" width="20" height="26" rx="2" fill="#220b13" stroke="#d4af61" strokeWidth="1.6" />
    <path d="M40 36v-6M44 36v-10M48 36v-4M52 36v-8" stroke="#7c68f5" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M44 50h6" stroke="#d4af61" strokeWidth="2" strokeLinecap="round" />
    <circle cx="72" cy="52" r="12" fill="#f3d27a" stroke="#c9a24a" strokeWidth="1.6" />
    <path d="M72 45v14M68.5 49h5.5a2.2 2.2 0 0 1 0 4.4h-4a2.2 2.2 0 0 0 0 4.4h5.5" stroke="#8a6a20" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const ReferIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <circle cx="26" cy="42" r="12" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <circle cx="26" cy="38" r="5" fill="#4a2230" stroke="#d4af61" strokeWidth="1.8" />
    <path d="M16 56c2-5 6-7 10-7s8 2 10 7" stroke="#d4af61" strokeWidth="2" strokeLinecap="round" />
    <circle cx="70" cy="42" r="12" fill="#fdf1e0" stroke="#c9a24a" strokeWidth="2" />
    <circle cx="70" cy="38" r="5" fill="#f6e3b0" stroke="#c9a24a" strokeWidth="1.8" />
    <path d="M60 56c2-5 6-7 10-7s8 2 10 7" stroke="#c9a24a" strokeWidth="2" strokeLinecap="round" />
    <rect x="40" y="10" width="20" height="16" rx="4" fill="#4a2230" stroke="#d4af61" strokeWidth="1.8" />
    <path d="M50 10v16M40 18h20" stroke="#d4af61" strokeWidth="1.4" />
    <circle cx="48" cy="36" r="5" fill="#f3d27a" stroke="#c9a24a" strokeWidth="1.4" />
  </svg>
);

/* Reward illustrations */
export const DebitCardIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <rect x="14" y="18" width="68" height="42" rx="7" fill="#8b7cf6" stroke="#d4af61" strokeWidth="2" />
    <rect x="22" y="28" width="16" height="11" rx="2.5" fill="#f3d27a" />
    <path d="M22 48h30M22 53h20" stroke="#fff" strokeOpacity=".8" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="68" cy="50" r="7" fill="#fff" fillOpacity=".35" />
  </svg>
);

export const CoffeeIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <path d="M30 26h34l-4 34H34l-4-34Z" fill="#efe2cf" stroke="#b08a5a" strokeWidth="2" />
    <rect x="26" y="18" width="42" height="9" rx="4" fill="#d9b98c" stroke="#b08a5a" strokeWidth="2" />
    <circle cx="47" cy="44" r="7" fill="#c9a24a" fillOpacity=".35" stroke="#8a6a20" strokeWidth="1.6" />
    <path d="M66 20l14 14M72 16l10 10" stroke="#c9a24a" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const CashbackIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <rect x="16" y="24" width="52" height="32" rx="6" fill="#3a1824" stroke="#d4af61" strokeWidth="2" />
    <circle cx="42" cy="40" r="9" fill="#4a2230" stroke="#d4af61" strokeWidth="1.8" />
    <path d="M42 34v12M38.5 37.5h5a2 2 0 0 1 0 4h-3a2 2 0 0 0 0 4h5" stroke="#d4af61" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M64 26c8-2 14 2 16 8" stroke="#c9a24a" strokeWidth="2.4" strokeLinecap="round" />
    <path d="m80 30-2 6-6-2" stroke="#c9a24a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="72" cy="50" r="8" fill="#f3d27a" stroke="#c9a24a" strokeWidth="1.6" />
  </svg>
);

export const StoreIllustration = (p: P) => (
  <svg viewBox="0 0 96 76" fill="none" {...p}>
    <path d="M30 26h32l4 34H26l4-34Z" fill="#e6dcff" stroke="#d4af61" strokeWidth="2" />
    <path d="M38 28v-6a10 10 0 0 1 20 0v6" stroke="#d4af61" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="60" y="40" width="18" height="14" rx="3" fill="#f6e3b0" stroke="#c9a24a" strokeWidth="1.8" transform="rotate(-12 60 40)" />
    <path d="M38 40h12M38 46h8" stroke="#7c68f5" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const GoogleIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z" />
    <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" />
    <path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.3-2.5Z" />
    <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6Z" />
  </svg>
);

export const AppleIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.6.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.8-1.1-2.8-4Zm-2.3-7.3c.7-.8 1.1-1.9 1-3-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.5Z" />
  </svg>
);

export const UserIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
  </svg>
);

export const ShieldIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
    <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z" strokeLinejoin="round" />
    <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronRight = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StarIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8L12 2.8Z" />
  </svg>
);
