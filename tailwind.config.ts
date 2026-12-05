import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void: {
          DEFAULT: "#07070c",
          raised: "#0d0d16",
          panel: "#13131f",
        },
        neon: {
          cyan: "#00f0ff",
          magenta: "#ff007f",
          violet: "#8b5cf6",
        },
        ink: {
          DEFAULT: "#e9e9f3",
          muted: "#9d9db4",
          faint: "#5d5d75",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "sans-serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "neon-cyan":
          "0 0 6px rgba(0,240,255,.6), 0 0 22px rgba(0,240,255,.35), 0 0 60px rgba(0,240,255,.16)",
        "neon-magenta":
          "0 0 6px rgba(255,0,127,.6), 0 0 22px rgba(255,0,127,.35), 0 0 60px rgba(255,0,127,.16)",
        "neon-violet":
          "0 0 6px rgba(139,92,246,.6), 0 0 22px rgba(139,92,246,.35), 0 0 60px rgba(139,92,246,.16)",
        glass:
          "0 10px 40px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.07)",
      },
      backgroundImage: {
        "neon-gradient":
          "linear-gradient(135deg, #00f0ff 0%, #8b5cf6 50%, #ff007f 100%)",
        "neon-line":
          "linear-gradient(90deg, transparent, #00f0ff, #8b5cf6, #ff007f, transparent)",
      },
      animation: {
        "glow-pulse": "glow-pulse 3.2s ease-in-out infinite",
        sheen: "sheen 0.9s ease",
        flicker: "flicker 5s linear infinite",
      },
    },
  },
  plugins: [
    plugin(({ addUtilities }) => {
      addUtilities({
        ".text-glow-cyan": {
          textShadow: "0 0 8px rgba(0,240,255,.7), 0 0 26px rgba(0,240,255,.4)",
        },
        ".text-glow-magenta": {
          textShadow: "0 0 8px rgba(255,0,127,.7), 0 0 26px rgba(255,0,127,.4)",
        },
        ".text-glow-violet": {
          textShadow: "0 0 8px rgba(139,92,246,.7), 0 0 26px rgba(139,92,246,.4)",
        },
        ".drop-glow-cyan": {
          filter: "drop-shadow(0 0 8px rgba(0,240,255,.6))",
        },
        ".drop-glow-magenta": {
          filter: "drop-shadow(0 0 8px rgba(255,0,127,.6))",
        },
        ".text-neon-gradient": {
          backgroundImage: "linear-gradient(135deg, #00f0ff, #8b5cf6 55%, #ff007f)",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          color: "transparent",
          WebkitTextFillColor: "transparent",
        },
        ".scrollbar-none": {
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        },
      });
    }),
  ],
};

export default config;
