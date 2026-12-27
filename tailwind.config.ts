import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Glossy blue panels with steel lines over the background picture. Orange for actions, money and links.
      colors: {
        bg: "#0C1630", // behind everything
        deep: "rgba(9,34,74,.5)", // inputs, opened settings
        panel: { DEFAULT: "rgba(18,58,112,.9)", dark: "rgba(13,42,88,.62)", on: "#2D6DB8" }, // main, cards, selected
        pop: "#163F78", // menus and windows that lie over the page (solid)
        line: "rgba(165,194,223,.32)", // borders and dividers
        seam: "#7C9FC4", // drawn lines and frames
        field: "#86A9CC", // text field borders
        ink: "#F7FAFF", // main text
        gold: { DEFAULT: "#FFC876", note: "#FFB04D", ink: "#452000" }, // money, links and highlights
        pine: "#12386C", // notes and picked options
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
          500: "#C0D1E8",
          600: "#CFDCEF",
          700: "#DEE8F6",
          800: "#ECF2FB",
          900: "#F7FAFF",
        },
        // "Good news" green.
        emerald: { 300: "#C9F0DC", 400: "#8FE0B8", 500: "#4FB98A", 600: "#2F8F6B" },
      },
      fontFamily: {
        sans: ["var(--font-text)", "Rockwell", "Georgia", "serif"],
        head: ["var(--font-head)", "Rockwell", "Georgia", "serif"],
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
