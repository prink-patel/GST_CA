/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          light: 'var(--color-primary-light)',
        },
        ui: {
          border: 'var(--color-border)',
          bg: 'var(--color-bg)',
          sidebar: 'var(--color-sidebar)',
          paper: 'var(--color-paper)',
        },
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        os: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        drawer: '-2px 0 12px rgba(0,0,0,0.1)',
      },
      animation: {
        slideInRight: 'slideInRight 0.3s ease-in-out',
      },
    },
  },
  plugins: [],
}
