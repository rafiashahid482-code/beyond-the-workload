import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Dark theme. "paper" is the page background and "ink" is the text colour.
        paper: { DEFAULT: "#1A1615", deep: "#221D1C", edge: "#2E2726" },
        night: "#110D0C",
        card: "#231E1D",
        ink: { DEFAULT: "#F1E9E0", soft: "#C7BBAE", faint: "#968A7F" },
        burgundy: { DEFAULT: "#B83A51", deep: "#9C2E43", light: "#E8899A" },
        rose: { DEFAULT: "#D07A70", pale: "#3A1C22" },
        rule: "#3A3230",
        cream: "#F6F2EC",
      },
      fontFamily: {
        serif: ["Newsreader", "Georgia", "Cambria", "Times New Roman", "serif"],
        sans: ['"Public Sans"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      fontSize: {
        display: ["clamp(3rem, 8vw, 6.25rem)", { lineHeight: "0.95", letterSpacing: "-0.025em" }],
        title: ["clamp(2.25rem, 5vw, 3.5rem)", { lineHeight: "1.05", letterSpacing: "-0.02em" }],
      },
      maxWidth: { prose: "40rem", page: "76rem" },
      keyframes: {
        drift: { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "var(--o, 0.6)", transform: "translateY(0)" } },
        rise: { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "none" } },
        grow: { "0%": { transform: "scaleX(0)" }, "100%": { transform: "scaleX(1)" } },
      },
      animation: {
        drift: "drift 900ms cubic-bezier(.2,.7,.2,1) both",
        rise: "rise 450ms cubic-bezier(.2,.7,.2,1) both",
        grow: "grow 700ms cubic-bezier(.2,.7,.2,1) both",
      },
    },
  },
  plugins: [],
};
export default config;
