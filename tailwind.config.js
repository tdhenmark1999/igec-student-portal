/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // IGEC-ish palette, tweak later
        primary: "#e91e63",
        accent: "#7c3aed",
      },
    },
  },
  plugins: [],
};
