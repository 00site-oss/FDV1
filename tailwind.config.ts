import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Red/teal smoke theme (matches public/bg.jpg). Surfaces are see-through so the
        // background shows behind every box.
        brand: {
          50: "rgba(43,179,186,.10)",
          100: "rgba(43,179,186,.16)",
          200: "rgba(43,179,186,.28)",
          300: "#a6e6e9", // light teal text
          400: "#66d2d8", // links
          500: "#2bb3ba",
          600: "#1a9aa1", // primary buttons
          700: "#3cc8cf", // hover / headings
          800: "#13737a",
          900: "#0e5459",
        },
        gold: "#2bb3ba", // legacy token name: the accent
        orange: { DEFAULT: "#f0952a", dark: "#d97b12", light: "#ffb24d" },
        ink: "#e4eff0", // main text (soft, slightly teal)
        bg: "#0f1216", // shown only before the image loads
        surface: "rgba(18, 26, 32, 0.55)", // see-through cards
        // grays for the dark theme, tinted to match: low = subtle tints, high = light text
        gray: {
          50: "rgba(255,255,255,.04)",
          100: "rgba(255,255,255,.08)",
          200: "rgba(255,255,255,.13)",
          300: "rgba(255,255,255,.2)",
          400: "#7f9aa1",
          500: "#9bb4ba",
          600: "#bcd0d4",
          700: "#d3e2e5",
          800: "#e6f0f2",
          900: "#f2f8f9",
        },
      },
      fontFamily: {
        sans: ["Inter", "Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.4)",
        soft: "0 0 40px rgba(43,179,186,.2)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp .35s ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;
