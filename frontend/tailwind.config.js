/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        oat: {
          50: '#FDFBF7',
          100: '#FAF8F5',
          200: '#F4EFE6',
          300: '#E8E1D5',
          400: '#D5CBB9',
          500: '#BDB19B',
        },
        clay: {
          50: '#FBF5F2',
          100: '#F5EAE4',
          200: '#E8D2C7',
          300: '#D6B4A3',
          500: '#B9785E',
          600: '#9E5F48',
          700: '#814B37',
        },
        sage: {
          50: '#F4F6F3',
          100: '#E6EAE4',
          200: '#CCD5C9',
          300: '#B0BFAC',
          500: '#7F8E77',
          600: '#67755F',
        },
        charcoal: {
          500: '#5C5856',
          700: '#3A3735',
          800: '#262423',
          900: '#191817',
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
