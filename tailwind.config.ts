import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Night look: glossy dark blue panels with steel lines over the background picture. Orange for actions, money and links.
      colors: {
        bg: "#070C18", // behind everything
        deep: "rgba(6,18,37,.5)", // inputs, opened settings
        panel: { DEFAULT: "rgba(11,30,56,.9)", dark: "rgba(8,22,44,.62)", on: "#1A395D" }, // main, cards, selected
        pop: "#0D213C", // menus and windows that lie over the page (solid)
        line: "rgba(57,101,145,.6)", // borders and dividers
        seam: "#365270", // drawn lines and frames
        field: "#375879", // text field borders
        ink: "#E6ECF6", // main text
        gold: { DEFAULT: "#FFC876", note: "#FFB04D", ink: "#452000" }, // money, links and highlights
        pine: "#0B1D36", // notes and picked options
        brand: {
          400: "#FFC06A", // links
          500: "#FF9A3D", // active marks
          600: "#EF6C17", // counters
        },
        // Neutrals tinted to the blue: low = subtle fills, high = light text.
        gray: {
          50: "rgba(220,234,252,.06)",
          100: "rgba(220,234,252,.12)",
          200: "rgba(200,220,245,.2)",
          300: "#6C8DB5",
          400: "#A9BEDB",
          500: "#AFC0D8",
          600: "#BFCDE1",
          700: "#CFDAE9",
          800: "#DCE4F0",
          900: "#E6ECF6",
        },
        // "Good news" green.
        emerald: { 300: "#C9F0DC", 400: "#8FE0B8", 500: "#4FB98A", 600: "#2F8F6B" },
      },
      fontFamily: {
        sans: ["var(--font-text)", "Tahoma", "Verdana", "sans-serif"],
        head: ["var(--font-head)", "Tahoma", "Verdana", "sans-serif"],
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
