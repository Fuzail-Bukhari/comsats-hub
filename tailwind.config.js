/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primaryBg: "var(--primary-bg)",
        secondaryBg: "var(--secondary-bg)",
        tertiaryBg: "var(--tertiary-bg)",
        quaternaryBg: "var(--quaternary-bg)",
        textPrimary: "var(--text-primary)",
        textSecondary: "var(--text-secondary)",
        textTertiary: "var(--text-tertiary)",
        textLoader: "var(--text-loader)",
        accentColor: "var(--accent-color)",
      },
    },
  },
  plugins: [],
};
