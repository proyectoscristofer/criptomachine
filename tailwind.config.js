/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        mcmBg: "#050816",
        mcmPanel: "rgba(10, 20, 40, 0.85)",
        mcmAccentCyan: "#22d3ee",
        mcmAccentPurple: "#a855f7",
        mcmDanger: "#f97373",
      },
      boxShadow: {
        neon: "0 0 25px rgba(34, 211, 238, 0.7)",
        neonPurple: "0 0 25px rgba(168, 85, 247, 0.7)",
      },
      backgroundImage: {
        "mcm-radial":
          "radial-gradient(circle at top, rgba(34,211,238,0.25), transparent 55%), radial-gradient(circle at bottom, rgba(168,85,247,0.3), transparent 60%)",
      },
      transitionTimingFunction: {
        mcm: "cubic-bezier(0.25, 0.8, 0.25, 1)",
      },
    },
  },
  plugins: [],
}
