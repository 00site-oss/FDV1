import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Near-black, thin quiet borders, one accent: red for actions. Gold only for money and links.
      colors: {
        bg: "#07080B",
        deep: "rgba(255,255,255,.035)", // inputs, opened settings
        panel: { DEFAULT: "#0B0C10", on: "#1C1E25" }, // cards, selected
        pop: "#111318", // menus and windows that lie over the page
        line: "rgba(255,255,255,.09)", // borders and dividers
        seam: "rgba(255,255,255,.17)", // the drawn frame: header boxes, page edges, tables
        field: "rgba(255,255,255,.34)", // text field borders
        ink: "#F4F5F7", // main text
        gold: { DEFAULT: "#EBCB82", note: "#EBCB82", ink: "#1C1503" }, // money, links and highlights
        pine: "#111318",
        brand: {
          50: "rgba(255,84,104,.07)",
          100: "rgba(255,84,104,.14)",
          200: "rgba(255,84,104,.26)",
          300: "#EBCB82", // card headings
          400: "#EBCB82", // links
          500: "#FF5468", // progress, focus
          600: "#D9172F", // primary buttons
          700: "#B80F26",
        },
        // Neutrals: low = subtle fills, high = light text.
        gray: {
          50: "rgba(255,255,255,.04)",
          100: "rgba(255,255,255,.08)",
          200: "rgba(255,255,255,.12)",
          300: "#3A3E48",
          400: "#868B96",
          500: "#9297A2",
          600: "#A6ABB5",
          700: "#BFC3CB",
          800: "#E1E3E8",
          900: "#F4F5F7",
        },
        // "Good news" green.
        emerald: { 300: "#C9F0DC", 400: "#8FE0B8", 500: "#4FB98A", 600: "#2F8F6B" },
      },
      fontFamily: {
        sans: ["var(--font-text)", "system-ui", "sans-serif"],
        head: ["var(--font-text)", "system-ui", "sans-serif"],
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
