/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // TUGON pink theme (from spec)
        'tugon-rose': '#8a2c5e', // deep rose (selected card)
        'tugon-pink': '#fbe3ec', // pastel pink (category cards)
        'tugon-mint': '#5f8f6e', // mint (task tracker)
        'tugon-mint-bg': '#e6f0e8', // mint background
        'status-red': '#b42318', // overdue
        'status-amber': '#9a5b00', // due soon
        'status-green': '#2f6b45', // completed on time
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Montserrat', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
