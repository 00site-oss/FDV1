import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark navy + red theme (matches the landing page)
        brand: {
          50: "#2a1520", // subtle red tint on dark
          100: "#3a1a26",
          200: "#5a2030",
          300: "#ff8b9a",
          400: "#ff6b7e",
          500: "#ff5c71",
          600: "#e8334a", // primary red
          700: "#f0445a", // hover / headings
          800: "#c42a3e",
          900: "#a3243a",
        },
        gold: "#e8334a", // legacy token name: the red accent
        crimson: { dark: "#c42a3e", DEFAULT: "#e8334a", light: "#ff5c71" },
        ink: "#f2f3f7", // main text
        bg: "#0b0d14", // page background
        surface: "#121621", // cards
        // inverted grays for the dark theme: low numbers = subtle dark, high numbers = light text
        gray: {
          50: "#171b26",
          100: "#232837",
          200: "#2d3344",
          300: "#3b4255",
          400: "#6b7285",
          500: "#8b91a3",
          600: "#b4b9c6",
          700: "#d3d6de",
          800: "#e6e8ee",
          900: "#f5f6f9",
        },
      },
      fontFamily: {
        sans: ["Inter", "Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.4)",
        soft: "0 0 40px rgba(232,51,74,.18)",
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
