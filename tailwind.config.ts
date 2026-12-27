import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Near-black with red, teal and violet light behind everything. Panels are see-through glass; red for actions, gold for money and links.
      colors: {
        bg: "#06080F", // behind everything
        bar: "#0A0D16", // header and LIVE line (solid: the page scrolls under the header)
        deep: "rgba(214,224,250,.05)", // opened settings, loading blocks
        panel: { on: "rgba(140,165,240,.18)" }, // selected, hover
        pop: "#11141F", // menus and windows that lie over the page (solid)
        line: "rgba(178,194,228,.18)", // borders and dividers
        field: "#75809B", // text field borders
        ink: "#F4F6FB", // main text
        gold: { DEFAULT: "#F3D48F", note: "#E8BE6A" }, // money, links and highlights
        glow: { blue: "#7FB4E8", teal: "#5CC6CF", violet: "#A583F0", gold: "#E8BE6A", red: "#F0566A" }, // lit edges
        brand: { 300: "#F3D48F", 400: "#F0CB80", 500: "#FF5468", 600: "#CF2039" },
        // Neutrals: low = subtle fills, high = light text.
        gray: {
          100: "rgba(214,224,250,.1)",
          300: "#4C5468",
          400: "#8D96AB",
          500: "#A3ACBF",
          600: "#B7BFCF",
          700: "#CED4E0",
          800: "#E4E8F0",
        },
        // "Good news" green.
        emerald: { 400: "#74DDB4", 500: "#4FB98A" },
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
