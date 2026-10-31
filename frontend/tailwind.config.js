/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Palette : bordeaux, vert clair, bleu marine nuit (boutons)
      colors: {
        bordeaux: { DEFAULT: '#6B1D2F', light: '#8B263E', dark: '#4E1522', soft: '#F3E3E6' },
        vert: { DEFAULT: '#1F7A4D', light: '#2A9461', bright: '#3FBF7F', soft: '#E3F2E7', pale: '#F3FAF5', line: '#CFE6D6' },
        navy: { DEFAULT: '#0B1A33', light: '#16294D', soft: '#DCE3EF' },
        sun: { DEFAULT: '#F2A33A', soft: '#FCEBCF' },
      },
      fontFamily: {
        heading: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        md: '0.75rem',
        xl: '1.25rem',
        '2xl': '1.75rem',
      },
      keyframes: {
        // 'none' en fin d'animation : un transform persistant piégerait les modales (position: fixed) dans leur parent
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(18px)' }, '100%': { opacity: 1, transform: 'none' } },
        'fade-in': { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        'pop-in': { '0%': { opacity: 0, transform: 'scale(.94) translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
        'float': { '0%,100%': { transform: 'translateY(0) rotate(0deg)' }, '50%': { transform: 'translateY(-14px) rotate(4deg)' } },
        'gradient-pan': { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        'shine': { '0%': { transform: 'translateX(-120%) skewX(-20deg)' }, '100%': { transform: 'translateX(220%) skewX(-20deg)' } },
        'ping-soft': { '0%': { boxShadow: '0 0 0 0 rgba(43,179,163,.55)' }, '100%': { boxShadow: '0 0 0 10px rgba(43,179,163,0)' } },
        'marquee': { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        'loadbar': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(300%)' } },
        'shimmer': { '100%': { transform: 'translateX(100%)' } },
        'wiggle': { '0%,100%': { transform: 'rotate(0)' }, '25%': { transform: 'rotate(-12deg)' }, '75%': { transform: 'rotate(12deg)' } },
      },
      animation: {
        'fade-up': 'fade-up .6s cubic-bezier(.22,1,.36,1) both',
        'fade-in': 'fade-in .25s ease-out both',
        'pop-in': 'pop-in .3s cubic-bezier(.22,1,.36,1) both',
        'float': 'float 7s ease-in-out infinite',
        'gradient-pan': 'gradient-pan 14s ease infinite',
        'ping-soft': 'ping-soft 1.8s ease-out infinite',
        'wiggle': 'wiggle .5s ease-in-out',
        'marquee': 'marquee 38s linear infinite',
        'spin-slow': 'spin-slow 22s linear infinite',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(21,23,28,.04), 0 2px 8px rgba(21,23,28,.05)',
        card: '0 2px 4px rgba(21,23,28,.04), 0 8px 24px rgba(21,23,28,.07)',
        elevated: '0 4px 8px rgba(21,23,28,.05), 0 20px 48px rgba(21,23,28,.12)',
        glow: '0 10px 30px -8px rgba(184,70,31,.55)',
      },
    },
  },
  plugins: [],
}
