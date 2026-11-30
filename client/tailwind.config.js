/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        voltix: {
          bg: '#F7F8F6',
          surface: '#EFF2EE',
          card: '#FFFFFF',
          cardHover: '#F3F5F2',
          border: '#E4E7E2',
          borderHighlight: '#C9D0C7',
          primary: '#0D7A52',
          primaryHover: '#0A6242',
          primarySoft: '#E8F5EF',
          accent: '#1D4ED8',
          accentHover: '#1E40AF',
          electric: '#1D4ED8',
          warning: '#9A4A06',
          danger: '#B91C1C',
          text: '#11181C',
          muted: '#526067',
          dim: '#64727A',
        },
      },
      fontFamily: {
        sans: ['"Public Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Sora"', '"Public Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'surface-sm': '0 1px 2px rgba(17, 24, 28, 0.05)',
        'surface-md': '0 4px 16px -2px rgba(17, 24, 28, 0.08), 0 1px 3px rgba(17, 24, 28, 0.04)',
        'surface-lg': '0 16px 40px -8px rgba(17, 24, 28, 0.14), 0 2px 6px rgba(17, 24, 28, 0.06)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
