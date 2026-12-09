/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2ff',
          100: '#e0e7ff',
          700: '#1e293b',
          800: '#131d35',
          900: '#0b1326',
          950: '#070c1a',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(11, 19, 38, 0.12)',
        glow: '0 10px 30px -10px rgba(37, 99, 235, 0.35)',
      },
    },
  },
  plugins: [],
};
