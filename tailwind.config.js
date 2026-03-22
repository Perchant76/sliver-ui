/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        blood: {
          dim:    "#4A0010",
          DEFAULT:"#8B0000",
          bright: "#C41E3A",
          vivid:  "#DC143C",
          glow:   "#FF1744",
        },
        panel:  "#0d0f12",
        card:   "#111318",
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
        ui:   ["IBM Plex Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
