import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Paper plane theme: dark wine pages, red for actions, banknote mint for money and links.
      colors: {
        bg: "#1C0509", // page
        deep: "#120306", // darker bands, table heads, inputs
        surface: "#2A0B12", // cards
        panel: { DEFAULT: "#260A11", dark: "#1F070D", on: "#3D111C" }, // signed-in frame: main, side/logs, selected
        line: "#5A1620", // borders and dividers
        field: "#9A5562", // text field borders
        ink: "#FBEFF1", // main text
        mint: { DEFAULT: "#C9F0DC", note: "#BFE8D0", ink: "#06282C" }, // the banknote
        pine: { DEFAULT: "#06282C", card: "#0B3A3E", line: "#2C7A78" }, // deep green panels
        brand: {
          50: "rgba(255,84,104,.07)",
          100: "rgba(255,84,104,.14)",
          200: "rgba(255,84,104,.26)",
          300: "#C9F0DC", // card headings
          400: "#9FE3C1", // links
          500: "#FF5468", // progress, focus
          600: "#D9172F", // primary buttons
          700: "#B80F26", // primary buttons, hover
        },
        // Neutrals tinted to the wine: low = subtle fills, high = light text.
        gray: {
          50: "rgba(255,226,230,.04)",
          100: "rgba(255,226,230,.09)",
          200: "#5A1620",
          300: "#6E2230",
          400: "#C09AA0",
          500: "#CBA8AE",
          600: "#DCC1C5",
          700: "#E6CDD1",
          800: "#F3E1E4",
          900: "#FBEFF1",
        },
        // "Good news" green, matched to the banknote.
        emerald: { 300: "#C9F0DC", 400: "#8FE0B8", 500: "#4FB98A", 600: "#17686D" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        head: ["var(--font-head)", "system-ui", "sans-serif"], // signed-in pages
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
