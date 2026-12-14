import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { am: "#FFD400", vm: "#E8222B", fundo: "#0b0b0e", card: "#16161c", linha: "#2a2a34", mut: "#a4a4ae", br: "#f5f5f0" },
      fontFamily: { cai: ["var(--font-cai)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
