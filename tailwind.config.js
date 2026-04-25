/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#937BA6',
        secondary: '#E57983',
        tertiary: '#FAB78C',
        quinary: '#99D4BA',
        'on-bg': '#2D2633',
        surface: '#FDFBFD',
        'surface-container': '#F5F1F7',
        'surface-high': '#EFE9F2',
        outline: '#B6A6C1',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'sans-serif'],
        display: ['"Playfair Display"', 'serif'],
      },
    },
  },
  plugins: [],
}
