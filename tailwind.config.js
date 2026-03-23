/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      borderRadius: {
        lg: "8px",
        md: "6px",
        sm: "4px",
      },
      colors: {
        background: "#ffffff",
        foreground: "#000000",
        card: {
          DEFAULT: "#ffffff",
          foreground: "#000000",
        },
        popover: {
          DEFAULT: "#ffffff",
          foreground: "#000000",
        },
        primary: {
          DEFAULT: "#000000",
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "#f1f5f9",
          foreground: "#0f172a",
        },
        muted: {
          DEFAULT: "#f1f5f9",
          foreground: "#64748b",
        },
        accent: {
          DEFAULT: "#f1f5f9",
          foreground: "#0f172a",
        },
        destructive: {
          DEFAULT: "#ef4444",
          foreground: "#f8fafc",
        },
        border: "#e2e8f0",
        input: "#e2e8f0",
        ring: "#94a3b8",
        chart: {
          1: "#3b82f6",
          2: "#ef4444",
          3: "#f59e0b",
          4: "#10b981",
          5: "#8b5cf6",
        },
        sidebar: {
          DEFAULT: "#f8fafc",
          foreground: "#0f172a",
          primary: "#0f172a",
          "primary-foreground": "#ffffff",
          accent: "#f1f5f9",
          "accent-foreground": "#0f172a",
          border: "#e2e8f0",
          ring: "#94a3b8",
        },
      },
    },
  },
  plugins: [],
};
