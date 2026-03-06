/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx,mdx}",
    "./components/**/*.{js,jsx,ts,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        skytop: "#84d8ff",
        skymid: "#65b7ff",
        skybottom: "#3f84d8",
      },
      boxShadow: {
        shell: "0 24px 60px rgba(2, 12, 30, 0.5), inset 0 0 0 2px rgba(255, 255, 255, 0.16)",
      },
      fontFamily: {
        pixel: ["Courier New", "Lucida Console", "monospace"],
        grotesk: ["Trebuchet MS", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
};
