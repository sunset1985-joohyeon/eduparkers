/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#d6006e',
          light: '#ff1a8c',
          dark: '#a80057',
          bg: 'rgba(214, 0, 110, 0.06)',
        },
      },
      fontFamily: {
        display: ['Outfit', 'sans-serif'],
        body: ['Noto Sans KR', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
