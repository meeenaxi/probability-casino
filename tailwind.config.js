/** @type {import('tailwindcss').Config} */
//
// LIGHT THEME — SESTECH palette (white · navy · maroon).
//
// The app was originally written for a dark theme using these token names, so
// we keep the names but re-point them at light-theme colours:
//   white  -> navy text   (text-white/60, border-white/10, bg-white/5 …  become navy tints)
//   ink    -> white / soft blue-grey surfaces (ink-900 = page, ink-800 = card)
//   gold   -> maroon accent (the logo's SESTECH red)
//   felt   -> pale blue-grey game surfaces
// Change colours here and the whole app follows.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        white: '#13244a', // navy "ink" — used for text and translucent tints
        ink: {
          900: '#ffffff',
          800: '#ffffff',
          700: '#f3f6fb',
          600: '#e9eef6',
          500: '#d9e1ee',
        },
        felt: {
          900: '#e3eaf5',
          800: '#edf2fa',
          700: '#f4f7fc',
          600: '#e6edf8',
          500: '#d3def0',
        },
        gold: {
          300: '#a3202f',
          400: '#8c1c2b',
          500: '#8c1c2b',
          600: '#7a1626',
          700: '#5e0f1c',
        },
        casino: {
          red: '#b01f2f',
          redDark: '#7f1220',
        },
        // candy-arcade accents (the fun colours)
        candy: {
          pink: '#ff7eb6',
          mint: '#5fe0b7',
          sky: '#5ec8ff',
          lemon: '#ffd95e',
          lilac: '#b69cff',
          peach: '#ff9f6b',
        },
        coin: { 300: '#fff3b0', 400: '#f6c945', 500: '#e0a81b', 600: '#b97d08' },
        // status colours darkened so they read on a light background
        emerald: {
          200: '#166534',
          300: '#15803d',
          400: '#16a34a',
          500: '#16a34a',
        },
        red: {
          200: '#991b1b',
          300: '#b91c1c',
          400: '#dc2626',
          500: '#dc2626',
        },
        amber: {
          200: '#92400e',
          700: '#b45309',
        },
      },
      fontFamily: {
        display: ['Fredoka', '"Playfair Display"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        gold: '0 0 0 1px rgba(122,22,38,0.25), 0 8px 24px -10px rgba(122,22,38,0.35)',
        felt: '0 10px 30px -16px rgba(19,36,74,0.25)',
        glow: '0 6px 18px -6px rgba(122,22,38,0.35)',
      },
      backgroundImage: {
        'gold-sheen': 'linear-gradient(135deg, #b82a3a 0%, #7a1626 100%)',
        coin: 'linear-gradient(135deg, #fff3b0 0%, #f6c945 45%, #d99a12 100%)',
      },
      keyframes: {
        fall: {
          '0%': { transform: 'translate3d(0,-10vh,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate3d(var(--dx,0),110vh,0) rotate(var(--rot,720deg))', opacity: '1' },
        },
        drift: {
          '0%': { transform: 'translate3d(0,0,0) rotate(0deg)' },
          '50%': { transform: 'translate3d(var(--sx,20px),-45vh,0) rotate(180deg)' },
          '100%': { transform: 'translate3d(0,-95vh,0) rotate(360deg)' },
        },
        spinslow: { to: { transform: 'rotate(360deg)' } },
        blink: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.25' } },
        wiggle: {
          '0%,100%': { transform: 'rotate(-6deg)' },
          '50%': { transform: 'rotate(6deg)' },
        },
        bouncy: {
          '0%,100%': { transform: 'translateY(0) scale(1)' },
          '40%': { transform: 'translateY(-14px) scale(1.05,0.95)' },
          '60%': { transform: 'translateY(0) scale(0.97,1.04)' },
        },
        banner: {
          '0%': { transform: 'scale(0) rotate(-12deg)', opacity: '0' },
          '60%': { transform: 'scale(1.2) rotate(4deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-2deg)', opacity: '1' },
        },
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pop: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        spinslow: 'spinslow 70s linear infinite',
        spinslowrev: 'spinslow 90s linear infinite reverse',
        blink: 'blink 1.2s ease-in-out infinite',
        wiggle: 'wiggle 1.6s ease-in-out infinite',
        bouncy: 'bouncy 2.4s ease-in-out infinite',
        banner: 'banner 0.6s cubic-bezier(.2,1.4,.4,1) both',
        floaty: 'floaty 4s ease-in-out infinite',
        pop: 'pop 0.25s ease-out',
      },
    },
  },
  plugins: [],
}
