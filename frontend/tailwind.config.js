export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {

        urban: '#21262D',
        cream: '#FAF3E8',
        parchment: '#F1E6D2',
        mustard: '#E8B84B',
        tangerine: '#EE7B30',
        coral: '#E0534A',
        burgundy: '#6E2233',
        emerald: '#208B64',
        turquoise: '#2FA6A8',
        espresso: '#231D1A',
        stone: '#8D8377',
      },
      fontFamily: {
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
