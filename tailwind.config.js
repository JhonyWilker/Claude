/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f7f9',
          100: '#e6ebf0',
          200: '#c7d2dc',
          300: '#9fb0c0',
          400: '#6f8799',
          500: '#4c657a',
          600: '#3a5064',
          700: '#2f4051',
          800: '#283544',
          900: '#1d2836',
          950: '#11171f',
        },
        accent: {
          500: '#c99a4a',
          600: '#b6863a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
