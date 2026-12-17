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
          50: "#f5f4ff",
          100: "#eceaff",
          200: "#dcd8ff",
          300: "#c2baff",
          400: "#a394ff",
          500: "#7c68f5",
          600: "#5b46e8", // primary button
          700: "#4a37c9",
          800: "#3d2fa3",
          900: "#342c82",
        },
        gold: "#c9a24a",
        ink: "#1a1b2e",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.05), 0 1px 3px rgba(16,24,40,.08)",
        soft: "0 8px 30px rgba(91,70,232,.12)",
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
