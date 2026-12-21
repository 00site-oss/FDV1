"use client";

import React, { useEffect, useState } from "react";

/**
 * Hero picture. If you add your own photo at public/hero.jpg (one you have the rights to use),
 * it is shown instead of this illustration automatically.
 */
export default function HeroArt() {
  const [photo, setPhoto] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setPhoto(true);
    img.src = "/hero.jpg";
  }, []);
  if (photo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/hero.jpg"
        alt="Someone earning rewards on a laptop at home"
        className="h-full w-full object-cover"
      />
    );
  return <Illustration />;
}

function Illustration() {
  return (
    <svg viewBox="0 0 440 300" className="h-full w-full" role="img" aria-label="Illustration of a person working on a laptop at a kitchen table">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7f3ec" /><stop offset="1" stopColor="#ece4d6" /></linearGradient>
        <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9f4fb" /><stop offset="1" stopColor="#cfe5f3" /></linearGradient>
        <linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9a873" /><stop offset="1" stopColor="#b98450" /></linearGradient>
        <linearGradient id="lap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f4f7" /><stop offset="1" stopColor="#c9ced6" /></linearGradient>
        <linearGradient id="sweater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8ddd0" /><stop offset="1" stopColor="#d6c7b5" /></linearGradient>
        <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a5a3b" /><stop offset="1" stopColor="#5e3a24" /></linearGradient>
      </defs>

      {/* room */}
      <rect width="440" height="300" fill="url(#wall)" />
      {/* tiles */}
      <g stroke="#e2d9ca" strokeWidth="1">
        {Array.from({ length: 6 }, (_, i) => <line key={`h${i}`} x1="0" x2="150" y1={110 + i * 18} y2={110 + i * 18} />)}
        {Array.from({ length: 8 }, (_, i) => <line key={`v${i}`} y1="110" y2="200" x1={i * 20} x2={i * 20} />)}
      </g>
      {/* upper cabinets */}
      <rect x="0" y="0" width="160" height="70" fill="#fbfaf7" stroke="#e5ddd0" />
      <line x1="80" y1="0" x2="80" y2="70" stroke="#e5ddd0" />
      <rect x="70" y="40" width="4" height="16" rx="2" fill="#c8bba8" />
      <rect x="86" y="40" width="4" height="16" rx="2" fill="#c8bba8" />
      {/* window */}
      <rect x="300" y="18" width="118" height="128" rx="3" fill="#fff" />
      <rect x="306" y="24" width="106" height="116" fill="url(#win)" />
      <line x1="359" y1="24" x2="359" y2="140" stroke="#fff" strokeWidth="5" />
      <line x1="306" y1="82" x2="412" y2="82" stroke="#fff" strokeWidth="5" />
      {/* plant */}
      <path d="M352 150c-4-18-18-24-22-34 10 2 18 12 22 22 0-14 4-26 12-34 0 14-4 26-6 38 6-10 16-16 26-16-8 8-18 16-22 26z" fill="#6aa86b" />
      <path d="M342 146h26l-4 18h-18z" fill="#c97a4b" />
      {/* counter + stove */}
      <rect x="0" y="200" width="440" height="10" fill="#d8cfc1" />
      <rect x="0" y="210" width="440" height="90" fill="#efe9df" />
      <rect x="14" y="214" width="70" height="80" rx="3" fill="#555b63" />
      <rect x="22" y="224" width="54" height="40" rx="2" fill="#2f343a" />
      <rect x="24" y="196" width="60" height="6" rx="2" fill="#3c4148" />
      {/* coffee maker + board */}
      <rect x="196" y="150" width="30" height="50" rx="3" fill="#3b3f45" />
      <rect x="201" y="176" width="20" height="16" rx="2" fill="#7b8089" />
      <path d="M244 120h26v80h-26z" fill="#c9965f" />
      <circle cx="257" cy="132" r="4" fill="#ab7a45" />

      {/* chair back */}
      <rect x="92" y="150" width="10" height="120" rx="3" fill="#a0703f" />
      <rect x="244" y="190" width="10" height="90" rx="3" fill="#a0703f" />

      {/* person */}
      <path d="M128 300c0-50 20-92 60-100 30-6 58 6 70 30 10 20 12 46 12 70z" fill="url(#sweater)" />
      <path d="M160 214c-8 6-14 18-16 30" stroke="#cbb9a3" strokeWidth="3" fill="none" />
      {/* hair back */}
      <path d="M152 140c-6-44 22-78 58-74 34 4 50 36 46 72-2 26-6 44-12 58l-74 4c-10-16-16-38-18-60z" fill="url(#hair)" />
      {/* neck + face */}
      <path d="M196 176h22v26h-22z" fill="#e9b898" />
      <ellipse cx="206" cy="136" rx="32" ry="38" fill="#f1c6a6" />
      {/* hair front */}
      <path d="M172 128c4-30 24-48 48-44 18 4 28 18 22 32-14-8-34-14-52-6-8 4-14 10-18 18z" fill="url(#hair)" />
      <path d="M238 112c10 20 8 52 2 74l14-4c6-24 6-50-6-70z" fill="url(#hair)" />
      {/* face details */}
      <path d="M188 134q6-5 12 0" stroke="#5a3a28" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M212 134q6-5 12 0" stroke="#5a3a28" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M194 154q12 10 24 0" stroke="#b5574e" strokeWidth="3" fill="#fff" strokeLinecap="round" />
      <circle cx="186" cy="148" r="6" fill="#f29c8f" opacity=".35" />
      <circle cx="228" cy="148" r="6" fill="#f29c8f" opacity=".35" />
      {/* arm holding mug */}
      <path d="M248 214c16 6 26 24 28 40l-18 6c-4-14-10-24-20-30z" fill="url(#sweater)" />
      <path d="M262 236h28v26a10 10 0 01-10 10h-8a10 10 0 01-10-10z" fill="#fff" stroke="#d9dde3" />
      <path d="M290 242c10 0 10 14 0 14" stroke="#d9dde3" strokeWidth="4" fill="none" />
      <circle cx="268" cy="248" r="6" fill="#f1c6a6" />

      {/* table */}
      <path d="M40 262h400v38H40z" fill="url(#table)" />
      <rect x="40" y="262" width="400" height="5" fill="#e6bb88" />
      {/* laptop */}
      <path d="M200 268l34-78h112l-28 78z" fill="url(#lap)" stroke="#aeb4bd" />
      <circle cx="275" cy="228" r="5" fill="#dfe3e8" />
      <path d="M140 268h190l8 8H132z" fill="#d5d9df" stroke="#aeb4bd" />
      {/* hand on keyboard */}
      <ellipse cx="188" cy="264" rx="16" ry="7" fill="#f1c6a6" />
      {/* plate */}
      <ellipse cx="96" cy="276" rx="34" ry="8" fill="#fff" stroke="#e1e4e8" />
      <ellipse cx="96" cy="275" rx="20" ry="4" fill="#f3f4f6" />
    </svg>
  );
}
