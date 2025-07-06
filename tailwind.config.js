/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // Essential for manual theme toggling
  theme: {
    extend: {
      colors: {
        // Semantic color names with light/dark variants
        bg: {
          primary: 'var(--primary-bg)',
          secondary: 'var(--secondary-bg)',
          tertiary: 'var(--tertiary-bg)',
          quaternary: 'var(--quaternary-bg)',
        },
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
          loader: 'var(--text-loader)',
          midgray: 'var(--text-mid-gray)',
        },
        accent: {
          DEFAULT: 'var(--accent-color)',
          transparent: 'var(--accent-color-transparent)',
          hover: 'var(--accent-color-hover)',
          active: 'var(--accent-color-dark)',
        },
        status: {
          success: {
            text: 'var(--success-text)',
            bg: 'var(--success-bg)',
            hover: 'var(--success-hover-bg)',
          },
          warning: {
            text: 'var(--warning-text)',
            bg: 'var(--warning-bg)',
            hover: 'var(--warning-hover-bg)',
          },
          error: {
            text: 'var(--error-text)',
            bg: 'var(--error-bg)',
            hover: 'var(--error-hover-bg)',
          },
        },
      },
      boxShadow: {
        'accent': '0 4px 14px 0 rgba(37, 99, 235, 0.2)', // Using accent color
        'accent-lg': '0 8px 24px 0 rgba(37, 99, 235, 0.3)',
        'dark-accent': '0 4px 14px 0 rgba(96, 165, 250, 0.3)', // Dark mode variant
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'theme-toggle': 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) 1', // For theme switch
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
      },
    },
  },
  plugins: [],
};