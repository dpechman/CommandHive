/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hive: {
          bg: '#080c14',
          panel: '#0d1526',
          border: '#1a2840',
          accent: '#00d4ff',
          green: '#00ff88',
          amber: '#ffb300',
          red: '#ff3366',
          purple: '#a855f7',
          neon: '#39ff14',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        neon: '0 0 20px rgba(0, 212, 255, 0.4)',
        'neon-green': '0 0 20px rgba(0, 255, 136, 0.4)',
        'neon-red': '0 0 20px rgba(255, 51, 102, 0.4)',
        'neon-amber': '0 0 20px rgba(255, 179, 0, 0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 4s linear infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          from: { boxShadow: '0 0 5px rgba(0, 212, 255, 0.2)' },
          to: { boxShadow: '0 0 30px rgba(0, 212, 255, 0.8)' },
        },
      },
    },
  },
  plugins: [],
};
