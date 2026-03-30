/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream:    "#F5F0EB",
        surface:  "#FDFAF7",
        navy:     "#0F1117",
        navysurf: "#1A1D2E",
        accent:   "#4A6FA5",
        accentdk: "#6B8EC4",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
}
