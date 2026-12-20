import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fbe9eb",
          100: "#f4cfd3",
          200: "#e8a3aa",
          300: "#d6707a",
          400: "#c04450",
          500: "#a8192a",
          600: "#a3121f", // primary (crimson)
          700: "#8a0e1a",
          800: "#6e0b15",
          900: "#520810",
        },
        gold: "#a3121f", // legacy token name: now the crimson accent
        crimson: { dark: "#6f0a15", DEFAULT: "#8c0f1d", light: "#b3172a" },
        ink: "#2b2b2b",
        bg: "#f3f3f3",
        surface: "#ffffff",
        gray: {
          50: "#f7f7f7",
          100: "#e4e4e4",
          200: "#d3d3d3",
          300: "#bdbdbd",
          400: "#8c8c8c",
          500: "#666666",
          600: "#4a4a4a",
          700: "#363636",
          800: "#262626",
          900: "#171717",
        },
      },
      fontFamily: {
        sans: ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,.18), 0 2px 6px rgba(0,0,0,.08)",
        soft: "0 8px 30px rgba(140,15,29,.18)",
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
