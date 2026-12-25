import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // One teal low-poly picture behind everything. Panels are see-through shades of it; red for actions, mint for money and links.
      colors: {
        bg: "#0F3C44", // behind everything
        deep: "rgba(2,18,22,.55)", // inputs, opened settings
        panel: { DEFAULT: "rgba(3,24,29,.28)", dark: "rgba(3,24,29,.42)", on: "#17525A" }, // main, side and cards, selected
        pop: "#0B2F36", // menus and windows that lie over the page (solid)
        line: "rgba(190,232,234,.17)", // borders and dividers
        seam: "#1F666B", // drawn lines and frames: a light facet of the teal picture
        field: "#6A9EA2", // text field borders
        ink: "#F3FBFB", // main text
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
        // Neutrals tinted to the teal: low = subtle fills, high = light text.
        gray: {
          50: "rgba(214,244,245,.05)",
          100: "rgba(214,244,245,.11)",
          200: "rgba(190,232,234,.17)",
          300: "#43797F",
          400: "#93B5B8",
          500: "#ABC8CA",
          600: "#C2D9DA",
          700: "#D3E5E6",
          800: "#E6F2F2",
          900: "#F3FBFB",
        },
        // "Good news" green, matched to the banknote.
        emerald: { 300: "#C9F0DC", 400: "#8FE0B8", 500: "#4FB98A", 600: "#17686D" },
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
