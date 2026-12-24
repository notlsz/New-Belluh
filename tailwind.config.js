// Belluh's Tailwind theme. The styles are compiled at build time (postcss.config.js, src/styles.css): until 2026-12-23
// every visitor's browser compiled them from cdn.tailwindcss.com, which kept the page blank for seconds and left it
// unstyled wherever that address is slow or blocked.
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './index.tsx', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        belluh: {
          25: 'var(--color-belluh-25, #FFFCFD)',
          50: 'var(--color-belluh-50, #FFF5F7)',
          100: 'var(--color-belluh-100, #FFE4E9)',
          200: 'var(--color-belluh-200, #FFD0DB)',
          300: 'var(--color-belluh-300, #FFC5D3)',
          400: 'var(--color-belluh-400, #FFB0C0)',
          500: 'var(--color-belluh-500, #FF90A5)',
          600: 'var(--color-belluh-600, #E11D48)',
          900: 'var(--color-belluh-900, #881337)',
        },
        paper: 'var(--color-belluh-25, #FFFCFD)',
        slate: {
          850: '#1e293b',
          900: '#0f172a',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Merriweather', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        'apple': '0 8px 30px rgba(0,0,0,0.04)',
        'float': '0 20px 40px -10px rgba(0,0,0,0.1)',
        'glow': '0 0 20px rgba(240, 173, 221, 0.5)',
        'soft': '0 4px 20px -2px rgba(0,0,0,0.05)',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out',
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pop': 'pop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        'float': 'float 6s ease-in-out infinite',
        'breathing': 'breathing 8s ease-in-out infinite',
        'marquee': 'marquee 40s linear infinite',
        'marquee-reverse': 'marqueeReverse 40s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        breathing: {
           '0%, 100%': { transform: 'scale(1)', opacity: '0.8' },
           '50%': { transform: 'scale(1.1)', opacity: '0.5' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        marqueeReverse: {
          '0%': { transform: 'translateX(-50%)' },
          '100%': { transform: 'translateX(0)' },
        },
      }
    }
  }
};
