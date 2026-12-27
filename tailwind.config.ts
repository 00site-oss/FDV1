import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      // Navy on top, white cards on a light page. The logo's red is only for the main button and what's new.
      colors: {
        bg: "#EEF2F8", // the page
        soft: "#F4F7FB", // areas inside a card
        navy: { DEFAULT: "#152347", 2: "#1F3060", 3: "#33467C", text: "#C5D0EA" }, // header, page top, footer; hover; lines and text on it
        ink: "#14213D", // main text
        line: "#E1E7F0", // dividers and card borders
        field: "#B4C0D6", // text field and button borders
        red: { DEFAULT: "#DB1B33", dark: "#B91328" },
        link: "#2B51B8",
        good: "#0B7A4B",
        bad: "#B4132B",
        warn: "#8A5600",
        gray: { 100: "#EEF2F8", 200: "#DCE3EE", 300: "#C2CCDD", 400: "#8894AD", 500: "#64708C", 600: "#56627E", 700: "#44506C", 800: "#2C3856", 900: "#14213D" },
      },
      fontFamily: { sans: ["var(--font)", "Helvetica Neue", "Arial", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
