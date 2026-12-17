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
          50: "#3a1824",
          100: "#4a2230",
          200: "#5e2e3e",
          300: "#8a6a3a",
          400: "#c9a24a",
          500: "#d4af61",
          600: "#d4af61", // primary button (gold)
          700: "#e3c27a",
          800: "#edd397",
          900: "#f5e3b5",
        },
        gold: "#d4af61",
        ink: "#f6efe6",
        bg: "#220b13",
        surface: "#2e1019",
        gray: {
          50: "#2a0e17",
          100: "#3a1824",
          200: "#4a2230",
          300: "#5e2e3e",
          400: "#a58d8f",
          500: "#c2aeab",
          600: "#d8c9c4",
          700: "#e6dad4",
          800: "#f0e8e2",
          900: "#f8f3ee",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.3), 0 1px 3px rgba(0,0,0,.35)",
        soft: "0 8px 30px rgba(212,175,97,.12)",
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
