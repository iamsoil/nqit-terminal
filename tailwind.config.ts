import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      animation: {
        "pulse-green": "pulse-green 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        "pulse-green": {
          "0%, 100%": {
            opacity: "1",
            boxShadow: "0 0 0 0 rgba(0, 255, 136, 0.7)",
          },
          "50%": {
            opacity: "0.8",
            boxShadow: "0 0 0 8px rgba(0, 255, 136, 0)",
          },
        },
      },
    },
  },
  plugins: [],
};
export default config;
