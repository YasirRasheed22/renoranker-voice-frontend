// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // ── Design token aliases ──────────────────────────────────────────
        accent: {
          DEFAULT: "#5B5BD6",
          50:  "#EDEDFB",
          100: "#D8D8F7",
          200: "#B1B1EF",
          300: "#8A8AE7",
          400: "#6363DC",
          500: "#5B5BD6",   // primary
          600: "#4A4AC9",
          700: "#3939B6",
          800: "#2D2D91",
          900: "#21216C",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          2: "#FAFAFA",
          glass: "rgba(255,255,255,0.82)",
        },
        bg: "#F6F7F9",
        ink: {
          DEFAULT: "#0D0D12",
          2: "#6B6B7B",
          3: "#9E9EAD",
        },
        bdr: {
          DEFAULT: "rgba(0,0,0,0.07)",
          strong: "rgba(0,0,0,0.12)",
        },
        ok:   "#17A363",
        err:  "#D0281A",
        warn: "#D38A00",
      },
      fontFamily: {
        sans: [
          "'Inter'",
          "-apple-system",
          "BlinkMacSystemFont",
          "'Segoe UI'",
          "system-ui",
          "sans-serif",
        ],
        mono: ["'JetBrains Mono'", "'Fira Code'", "monospace"],
      },
      fontSize: {
        "2xs": ["10px", "14px"],
        xs:   ["11px", "15px"],
        sm:   ["12.5px", "18px"],
        base: ["14px", "20px"],
        md:   ["15px", "22px"],
        lg:   ["17px", "24px"],
        xl:   ["20px", "28px"],
        "2xl":["24px", "32px"],
        "3xl":["30px", "38px"],
      },
      borderRadius: {
        sm:   "6px",
        md:   "10px",
        lg:   "14px",
        xl:   "18px",
        "2xl":"22px",
        "3xl":"28px",
      },
      boxShadow: {
        xs:    "0 1px 2px rgba(0,0,0,0.04)",
        sm:    "0 1px 4px rgba(0,0,0,0.05), 0 0 0 1px rgba(0,0,0,0.04)",
        md:    "0 3px 12px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.04)",
        lg:    "0 6px 24px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.05)",
        xl:    "0 12px 48px rgba(0,0,0,0.10), 0 0 0 1px rgba(0,0,0,0.05)",
        glass: "0 8px 40px rgba(0,0,0,0.10), 0 0 0 1px rgba(255,255,255,0.55)",
        "accent-glow": "0 4px 20px rgba(91,91,214,0.22)",
        "ok-glow":     "0 4px 16px rgba(23,163,99,0.25)",
        "err-glow":    "0 4px 16px rgba(208,40,26,0.22)",
      },
      backdropBlur: {
        glass: "20px",
      },
      backgroundImage: {
        "gradient-accent": "linear-gradient(135deg, #6363DC, #5B5BD6, #4A4AC9)",
        "gradient-accent-soft": "linear-gradient(135deg, #EDEDFB, #E2E2FA)",
        "gradient-bg": "linear-gradient(160deg, #F6F7F9 0%, #F2F3F8 100%)",
        "gradient-ok":  "linear-gradient(135deg, #22C55E, #17A363)",
        "gradient-err": "linear-gradient(135deg, #EF4444, #D0281A)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to:   { opacity: "1", transform: "scale(1)" },
        },
        "pulse-ring": {
          "0%":   { transform: "scale(0.85)", opacity: "0.6" },
          "70%":  { transform: "scale(1.45)", opacity: "0" },
          "100%": { transform: "scale(0.85)", opacity: "0" },
        },
        spin: {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-in":    "fade-in 0.2s ease both",
        "scale-in":   "scale-in 0.2s ease both",
        "pulse-ring": "pulse-ring 2s ease-out infinite",
        spin:         "spin 1s linear infinite",
      },
    },
  },
  plugins: [],
};
