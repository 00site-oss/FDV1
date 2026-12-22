import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Classic light theme: blue bar, orange highlights, green call-to-action
        brand: {
          50: "#eef4fc",
          100: "#d9e7f9",
          200: "#b3cdf1",
          300: "#7eaae6",
          400: "#4f8ad9",
          500: "#3a78cf",
          600: "#2f6bc4", // primary blue
          700: "#24579f", // hover / headings
          800: "#1d477f",
          900: "#173a66",
        },
        gold: "#2f6bc4", // legacy token name: the primary accent (blue)
        orange: { DEFAULT: "#f0952a", dark: "#d97b12", light: "#ffb24d" },
        ink: "#1f2a37", // main text
        bg: "#b9c9dd", // page background (around the white page)
        surface: "#ffffff", // cards
      },
      fontFamily: {
        sans: ["Inter", "Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(31,52,94,.08), 0 2px 8px rgba(31,52,94,.06)",
        soft: "0 6px 24px rgba(31,52,94,.12)",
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
