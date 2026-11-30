/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/renderer/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        black: '#090A0D',
        charcoal: '#15171C',
        gold: '#C6A15B',
        'gold-light': '#E4C987',
        grey: '#A6A6A6',
        'au-black': '#090A0D',
        'au-charcoal': '#15171C',
        'au-gold': '#C6A15B',
        'au-light-gold': '#E4C987',
        'au-grey': '#A6A6A6',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
