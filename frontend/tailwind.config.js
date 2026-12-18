/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF1D6',
        'cream-deep': '#F9E4BC',
        'festive-red': '#ED303B',
        'christmas-green': '#26A653',
        'sunshine-yellow': '#FFD447',
        'sky-blue': '#55C5EA',
        'berry-pink': '#ED649B',
        'deep-burgundy': '#68253D',
        ink: '#171717',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        poster: '4px 4px 0px #171717',
        'poster-lg': '6px 6px 0px #171717',
        'poster-sm': '2px 2px 0px #171717',
      },
    },
  },
  plugins: [],
};
