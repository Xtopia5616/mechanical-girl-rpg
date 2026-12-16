/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: {
          100: '#f8f3ea', 200: '#e7e4dc', 300: '#d7d2ca', 400: '#b5b4ae',
          500: '#999a99', 600: '#666663', 700: '#484744', 800: '#343536',
          900: '#1c1e20', 950: '#101215',
        },
        brass: {
          100: '#fff2d4',
          200: '#f5dfb5',
          300: '#eac486',
          400: '#dbad6c',
          500: '#b78c4e',
          600: '#956634',
        },
        arcane: {
          400: '#38bdf8',
          500: '#0ea5e9',
        },
      },
    },
  },
  plugins: [],
};
