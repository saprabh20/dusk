/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        night: {
          950: '#06050b',
          900: '#0b0914',
          800: '#13101f',
          700: '#1c182c',
        },
        mist: {
          50: '#f4f1fb',
          100: '#e6e1f3',
          300: '#bdb6d3',
          400: '#9a93b2',
          500: '#766f8f',
        },
        dusk: {
          coral: '#ff8a5b',
          rose: '#ff5fa2',
          violet: '#8b7bff',
        },
        status: {
          todo: '#a99cff',
          progress: '#5cc8ff',
          review: '#ffb454',
          done: '#4ade9b',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.06), 0 20px 60px -20px rgba(139,123,255,0.45)',
        lift: '0 24px 60px -24px rgba(0,0,0,0.8)',
        card: '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 12px 32px -18px rgba(0,0,0,0.9)',
      },
      animation: {
        floatIn: 'floatIn 420ms cubic-bezier(0.22, 1, 0.36, 1) both',
        drift: 'drift 22s ease-in-out infinite alternate',
        driftSlow: 'drift 34s ease-in-out infinite alternate-reverse',
        bob: 'bob 7s ease-in-out infinite',
        marquee: 'marquee 40s linear infinite',
        shimmer: 'shimmer 6s linear infinite',
      },
      keyframes: {
        floatIn: {
          '0%': { opacity: 0, transform: 'translateY(14px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        drift: {
          '0%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(6%, -4%, 0) scale(1.08)' },
          '100%': { transform: 'translate3d(-5%, 5%, 0) scale(0.96)' },
        },
        bob: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
      },
    },
  },
  plugins: [],
};
