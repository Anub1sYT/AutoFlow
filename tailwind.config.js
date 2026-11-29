/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#f4f5f6',
          100: '#e7e8eb',
          200: '#d2d4d9',
          300: '#aeb1b8',
          400: '#85898f',
          500: '#666a70',
          600: '#4f5358',
          700: '#3c3f44',
          800: '#26282b',
          900: '#171819',
          950: '#101114',
        },
        milk: {
          50: '#FCFCFB',
          100: '#F8F8F6',
          200: '#F1F1ED',
          300: '#E9E9E3',
        },
        brand: {
          50: '#eef3fe',
          100: '#dae6fd',
          200: '#bcd3fc',
          300: '#8eb6f9',
          400: '#5990f5',
          500: '#2f6df0',
          600: '#1765E8',
          700: '#1551c4',
          800: '#18449e',
          900: '#1a3d7d',
        },
        lime: {
          50: '#f8fee0',
          100: '#edfdb7',
          200: '#dcfb7e',
          300: '#cef23f',
          400: '#D5F52B',
          500: '#b6d80c',
          600: '#8da208',
        },
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'slide-down': {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.4s ease both',
        'scale-in': 'scale-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-down': 'slide-down 0.2s ease both',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,17,20,0.04), 0 6px 20px -10px rgba(16,17,20,0.10)',
        soft: '0 1px 2px rgba(16,17,20,0.05)',
        lift: '0 12px 40px -16px rgba(16,17,20,0.18)',
      },
    },
  },
  plugins: [],
};
