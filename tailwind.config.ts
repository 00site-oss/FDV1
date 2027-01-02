import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // White with cobalt and lime. The values are in app/globals.css: light ones for the pages, dark ones inside .fd-dark (chat, partner tiles, rank card).
      colors: {
        bg: "var(--bg)", // behind everything
        deep: "var(--deep)", // inputs, opened settings
        panel: { DEFAULT: "var(--panel)", dark: "var(--paneldark)", on: "var(--panelon)" }, // main, boxes in it, selected
        pop: "var(--pop)", // menus and windows that lie over the page (solid)
        line: "var(--line)", // borders and dividers
        seam: "var(--seam)", // frames
        field: "var(--field)", // text field borders
        ink: "var(--ink)", // main text
        gold: { DEFAULT: "var(--gold)", note: "var(--note)", ink: "#0B1233" }, // points and highlights
        pine: { DEFAULT: "var(--pine)", card: "var(--pop)", line: "var(--seam)" }, // good news
        brand: { 50: "var(--g50)", 100: "var(--g100)", 200: "var(--g200)", 300: "var(--link)", 400: "var(--link)", 500: "var(--link)", 600: "var(--action)", 700: "#0D37B8" },
        gray: { 50: "var(--g50)", 100: "var(--g100)", 200: "var(--g200)", 300: "var(--g300)", 400: "var(--g400)", 500: "var(--g500)", 600: "var(--g600)", 700: "var(--g700)", 800: "var(--g800)", 900: "var(--g900)" }, // low = subtle fills, high = text
        emerald: { 300: "var(--good)", 400: "var(--good)", 500: "#4FB98A", 600: "#2F8F6B" },
        red: { 300: "var(--bad)", 400: "var(--bad)" },
        amber: { 200: "var(--warn)", 300: "var(--warn)" },
      },
      fontFamily: {
        sans: ["var(--font-text)", "system-ui", "sans-serif"],
        head: ["var(--font-head)", "system-ui", "sans-serif"],
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp .35s ease-out backwards",
      },
    },
  },
  plugins: [],
};
export default config;
