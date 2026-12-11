/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#24402F",
        forestDeep: "#1B3025",
        lime: "#C9EA8D",
        limeSoft: "#E4EFD2",
        panel: "#E9E6DC",
        panelSoft: "#F7F5EE",
        navy: "#16251C",
        royal: "#24422F",
        royalSoft: "#E4EFD2",
        gold: "#C9EA8D",
        cream: "#E9E6DC",
        soft: "#F1EDE3",
        ink: "#111A15",
        muted: "#6F7A71",
        line: "#DCD7CA",
        lineStrong: "#C9C3B4",
        ok: "#3C7A54",
        ember: "#D9772F",
        potential: "#7A9A5A",
        slateblue: "#4E6B57",
        danger: "#B42318",
      },
      fontFamily: {
        sans: [
          "Instrument Sans",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        display: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        poppins: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)",
        lift: "0 18px 40px -24px rgba(25, 27, 80, 0.35), 0 8px 16px -12px rgba(25, 27, 80, 0.16)",
      },
    },
  },
  plugins: [],
};
