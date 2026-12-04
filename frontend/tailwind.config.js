/** @type {import('tailwindcss').Config} */
// Colours come from CSS variables in src/index.css, so dark and light themes
// share every component. "hsl(var(--x) / <alpha-value>)" lets us write bg-accent/20.
const token = (name) => `hsl(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.5rem", screens: { "2xl": "1200px" } },
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        background: token("background"),
        surface: token("surface"),
        "surface-2": token("surface-2"),
        border: token("border"),
        foreground: token("foreground"),
        muted: token("muted"),
        accent: { DEFAULT: token("accent"), foreground: token("accent-foreground") },
        success: token("success"),
        warning: token("warning"),
        danger: token("danger"),
      },
      borderRadius: { lg: "12px", md: "8px", sm: "6px", xl: "16px" },
      boxShadow: {
        glow: "0 0 0 1px hsl(var(--accent) / 0.4), 0 8px 24px -8px hsl(var(--accent) / 0.5)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: { "fade-in": "fade-in 200ms ease-out" },
    },
  },
  plugins: [],
};
