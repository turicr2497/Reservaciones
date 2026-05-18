/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Barlow Condensed"', 'sans-serif'],
        body: ['Barlow', 'sans-serif'],
        sans: ['Barlow', 'sans-serif'],
      },
      colors: {
        red: { DEFAULT: '#FF2D4B', dim: '#cc1f38' },
        gold: '#F5A623',
        bg: '#080B10',
        surface: { DEFAULT: '#0F1319', 2: '#161C25', 3: '#1D2535' },
        border: { DEFAULT: '#232D3F', 2: '#2A3650' },
        muted: { DEFAULT: '#6B7A99', 2: '#4A5568' },
      },
    },
  },
  plugins: [],
};
