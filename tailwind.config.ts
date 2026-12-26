import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // One navy picture with red and gold ribbons behind everything. Panels are see-through navy; red for actions, gold for money and links.
      colors: {
        bg: "#0C1630", // behind everything
        deep: "rgba(4,9,24,.5)", // inputs, opened settings
        panel: { DEFAULT: "rgba(9,16,38,.82)", dark: "rgba(8,14,34,.88)", on: "#24365F" }, // main, side and cards, selected
        pop: "#101C3B", // menus and windows that lie over the page (solid)
        line: "rgba(200,212,245,.16)", // borders and dividers
        seam: "#3B5184", // drawn lines and frames
        field: "#7C8DB8", // text field borders
        ink: "#F5F7FD", // main text
        gold: { DEFAULT: "#F3DFA8", note: "#E8CB85", ink: "#1C1503" }, // money, links and highlights
        pine: { DEFAULT: "#0A1228", card: "#122045", line: "#3B5184" }, // deep panels
        brand: {
          50: "rgba(255,84,104,.07)",
          100: "rgba(255,84,104,.14)",
          200: "rgba(255,84,104,.26)",
          300: "#F3DFA8", // card headings
          400: "#EBCB82", // links
          500: "#FF5468", // progress, focus
          600: "#D9172F", // primary buttons
          700: "#B80F26", // primary buttons, hover
        },
        // Neutrals tinted to the navy: low = subtle fills, high = light text.
        gray: {
          50: "rgba(214,224,250,.05)",
          100: "rgba(214,224,250,.11)",
          200: "rgba(200,212,245,.16)",
          300: "#55668F",
          400: "#98A5C4",
          500: "#AEBAD6",
          600: "#C4CDE3",
          700: "#D5DCED",
          800: "#E7EBF6",
          900: "#F5F7FD",
        },
        // "Good news" green.
        emerald: { 300: "#C9F0DC", 400: "#8FE0B8", 500: "#4FB98A", 600: "#2F8F6B" },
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
