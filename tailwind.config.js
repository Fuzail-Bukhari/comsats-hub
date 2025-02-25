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
        accentColorHover: "var(--accent-color-hover)",
        accentColorActive: "var(--accent-color-active)",
        textMidGray: "var(--text-mid-gray)", // Added for mid-gray text
        successText: "var(--success-text)",
        successBg: "var(--success-bg)",
        successHoverBg: "var(--success-hover-bg)",
        warningText: "var(--warning-text)",
        warningBg: "var(--warning-bg)",
        warningHoverBg: "var(--warning-hover-bg)",
        errorText: "var(--error-text)",
        errorBg: "var(--error-bg)",
        errorHoverBg: "var(--error-hover-bg)",
      },
    },
  },
  plugins: [],
};