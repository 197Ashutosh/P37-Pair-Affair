/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: '#FF6B5A',
        tangerine: '#FF9A3C',
        sunshine: '#FFD166',
        buttercream: '#FFF6E0',
        ivory: '#FFFCF4',
        leaf: '#52C44D',
        emerald: '#1FAF73',
        aqua: '#2EC4C6',
        turquoise: '#5EC8D8',
        strawberry: '#F04E5E',
        wood: '#7A4B2A',
        'wood-dark': '#4A2C18',
        cocoa: '#2D241E',
      },
      fontFamily: {
        display: ['"Fredoka"', '"Nunito"', 'system-ui', 'sans-serif'],
        sans: ['"Nunito"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        toy: '0 4px 0 rgba(74, 44, 24, 0.32), 0 8px 20px rgba(45, 36, 30, 0.16)',
        'toy-sm': '0 2px 0 rgba(74, 44, 24, 0.28), 0 4px 10px rgba(45, 36, 30, 0.12)',
        'toy-lg': '0 6px 0 rgba(74, 44, 24, 0.32), 0 14px 32px rgba(45, 36, 30, 0.22)',
      },
    },
  },
  plugins: [],
};
