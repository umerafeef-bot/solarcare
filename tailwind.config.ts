import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#0F4C2E',
          950: '#072417',
          900: '#0A3822',
          800: '#0F4C2E',
          700: '#17603C',
          600: '#22754C',
          500: '#2C8660',
          400: '#4A9E78',
          300: '#8CC3A6',
          200: '#B9DCC8',
          100: '#DCEBE2',
          50: '#EEF6F1',
        },
        mint: {
          DEFAULT: '#7FD1A0',
          50: '#F0FAF4',
          100: '#E2F5EA',
          200: '#C4EAD3',
          300: '#A2DFBB',
          400: '#7FD1A0',
          500: '#57B980',
          600: '#2F8F5C',
          700: '#25744A',
        },
        mist: '#F3F6F4',
        ink: '#1A1A1A',
        sand: '#C9A876',
        clay: '#9A7448',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Arabic', 'system-ui', 'sans-serif'],
        display: ['Inter', 'Noto Nastaliq Urdu', 'Noto Sans Arabic', 'sans-serif'],
      },
      fontWeight: {
        normal: '400',
        medium: '600',
        semibold: '600',
        bold: '600',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 18px 50px -24px rgba(15, 76, 46, 0.28)',
        lift: '0 24px 60px -28px rgba(15, 76, 46, 0.38)',
        card: '0 2px 0 0 rgba(15, 76, 46, 0.04), 0 18px 45px -32px rgba(15, 76, 46, 0.35)',
      },
      keyframes: {
        'drift-dust': {
          '0%': { transform: 'translate3d(0,-8px,0)', opacity: '0' },
          '20%': { opacity: '0.7' },
          '100%': { transform: 'translate3d(10px,140px,0)', opacity: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'sweep': {
          '0%': { transform: 'translateX(-10%) rotate(18deg)' },
          '100%': { transform: 'translateX(110%) rotate(18deg)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.8s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        'float-slow': 'float-slow 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
