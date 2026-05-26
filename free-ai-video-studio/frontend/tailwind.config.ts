import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#080B10",
        panel: "#101722",
        panel2: "#162232",
        line: "#263447",
        aqua: "#5DE2E7",
        lime: "#B8F05D",
        rose: "#FF6B8A",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(93,226,231,.18), 0 18px 60px rgba(0,0,0,.35)",
      },
    },
  },
  plugins: [],
};

export default config;
