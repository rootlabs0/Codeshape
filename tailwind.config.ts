export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: "#0b0d10",
          panel: "#111418",
          border: "#1f242b",
          text: "#e6e8eb",
          muted: "#8a93a0",
          accent: "#6ee7b7",
        },
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
