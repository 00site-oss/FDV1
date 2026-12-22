import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark purple theme (matches the wave background in public/bg.jpg)
        brand: {
          50: "#1b1428",
          100: "#251a3a",
          200: "#3a2861",
          300: "#cbb6ff", // light purple text
          400: "#a98bff", // links
          500: "#8b5cf6",
          600: "#7c3aed", // primary buttons
          700: "#9b6dff", // hover (lighter on dark) / headings
          800: "#5b21b6",
          900: "#4c1d95",
        },
        gold: "#8b5cf6", // legacy token name: the accent
        orange: { DEFAULT: "#f0952a", dark: "#d97b12", light: "#ffb24d" },
        ink: "#f1edf9", // main text
        bg: "#0a0710", // page background behind the image
        surface: "#17121f", // cards
        // inverted grays for the dark theme: low numbers = subtle dark, high numbers = light text
        gray: {
          50: "#1d1727",
          100: "#262033",
          200: "#322a42",
          300: "#433958",
          400: "#7a7090",
          500: "#9a91ad",
          600: "#bdb5cc",
          700: "#d6d0e1",
          800: "#e8e4ef",
          900: "#f6f4fa",
        },
      },
      fontFamily: {
        sans: ["Inter", "Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.4)",
        soft: "0 0 40px rgba(139,92,246,.2)",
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
