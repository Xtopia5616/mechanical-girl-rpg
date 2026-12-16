/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brass: {
          300: '#e6c57a',
          400: '#d4a84f',
          500: '#b8892d',
          600: '#8f661d',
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
