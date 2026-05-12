/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#edfaf5',
          100: '#d2f4e7',
          200: '#a9e8d1',
          300: '#71d5b5',
          400: '#38ba92',
          500: '#169d78',
          600: '#0a7f62',
          700: '#096650',
          800: '#095140',
          900: '#084335',
        },
        surface: {
          900: '#050e17',
          800: '#091520',
          700: '#0f2035',
          600: '#152c48',
          500: '#1c3a5e',
        },
      },
      fontFamily: {
        display: ['"Clash Display"', 'sans-serif'],
        body: ['"Satoshi"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'mesh-gradient': 'radial-gradient(at 40% 20%, hsla(160,80%,20%,0.4) 0px, transparent 50%), radial-gradient(at 80% 0%, hsla(200,70%,15%,0.4) 0px, transparent 50%), radial-gradient(at 0% 50%, hsla(155,60%,15%,0.3) 0px, transparent 50%)',
      },
      animation: {
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite',
        'fade-in': 'fade-in 0.4s ease-out',
        'slide-up': 'slide-up 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'shimmer': 'shimmer 1.5s infinite',
        'wave': 'wave 1.2s ease-in-out infinite',
      },
      keyframes: {
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(22,157,120,0.5)' },
          '70%': { transform: 'scale(1)', boxShadow: '0 0 0 12px rgba(22,157,120,0)' },
          '100%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(22,157,120,0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'wave': {
          '0%, 100%': { transform: 'scaleY(0.4)' },
          '50%': { transform: 'scaleY(1.2)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
