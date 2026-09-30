/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        voltix: {
          bg: '#080C14',
          card: '#0F1626',
          cardHover: '#162035',
          border: '#1A2438',
          borderHighlight: '#2A3B5C',
          primary: '#10B981',      // Neon Emerald Green (Charging/Energy)
          primaryHover: '#059669',
          accent: '#06B6D4',       // Electric Cyan
          accentHover: '#0891B2',
          electric: '#3B82F6',     // High-voltage Blue
          warning: '#F59E0B',      // Busy/Occupied Amber
          danger: '#EF4444',       // Offline/Error Red
          text: '#F8FAFC',
          muted: '#94A3B8',
          dim: '#64748B',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-primary': '0 0 25px -5px rgba(16, 185, 129, 0.4)',
        'glow-accent': '0 0 25px -5px rgba(6, 182, 212, 0.4)',
        'glow-card': '0 8px 30px rgba(0, 0, 0, 0.6)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
    },
  },
  plugins: [],
}
