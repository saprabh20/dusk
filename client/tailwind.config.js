/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Manrope', 'sans-serif'],
      },
      colors: {
        ink: '#0f172a',
        panel: '#f8fafc',
        accent: {
          50: '#eef4ff',
          100: '#dbe8ff',
          500: '#4f7cff',
          600: '#365fe5',
          700: '#2949b3',
        },
      },
      boxShadow: {
        soft: '0 18px 45px -24px rgba(15, 23, 42, 0.45)',
        card: '0 16px 38px -22px rgba(15, 23, 42, 0.28)',
      },
      animation: {
        floatIn: 'floatIn 240ms ease-out',
        pulseGlow: 'pulseGlow 1.8s ease-in-out infinite',
      },
      keyframes: {
        floatIn: {
          '0%': { opacity: 0, transform: 'translateY(12px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(79, 124, 255, 0.0)' },
          '50%': { boxShadow: '0 0 0 12px rgba(79, 124, 255, 0.08)' },
        },
      },
    },
  },
  plugins: [],
};

