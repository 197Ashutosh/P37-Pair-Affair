/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#070B14',
        'noir-surface': '#0F172A',
        'noir-panel': '#111A2E',
        'neon-cyan': '#00F0FF',
        'blood-crimson': '#FF2A5F',
        'noir-amber': '#F59E0B',
        'noir-emerald': '#10B981',
        // Legacy aliases remapped to cyber-noir palette for clean compatibility
        cream: '#070B14',
        'cream-deep': '#0F172A',
        'festive-red': '#FF2A5F',
        'christmas-green': '#10B981',
        'sunshine-yellow': '#F59E0B',
        'sky-blue': '#00F0FF',
        'berry-pink': '#FF2A5F',
        'deep-burgundy': '#1F0A14',
        ink: '#E2E8F0',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.3), inset 0 0 1px rgba(0, 240, 255, 0.45)',
        'glow-crimson': '0 0 22px rgba(255, 42, 95, 0.34), inset 0 0 1px rgba(255, 42, 95, 0.45)',
        'glow-amber': '0 0 22px rgba(245, 158, 11, 0.34), inset 0 0 1px rgba(245, 158, 11, 0.45)',
        'glow-emerald': '0 0 20px rgba(16, 185, 129, 0.32)',
        noir: '0 12px 36px rgba(0, 0, 0, 0.65)',
        // Legacy shadow aliases remapped to crisp glowing depth
        poster: '0 8px 24px rgba(0, 0, 0, 0.55)',
        'poster-lg': '0 14px 38px rgba(0, 0, 0, 0.72)',
        'poster-sm': '0 4px 12px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
