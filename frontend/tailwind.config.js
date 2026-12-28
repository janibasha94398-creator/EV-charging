/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#16A34A',
          dark: '#15803D',
          light: '#DCFCE7',
          soft: '#F0FDF4',
          border: '#BBF7D0',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          secondary: '#F8FAFC',
        },
        ink: {
          DEFAULT: '#111827',
          secondary: '#64748B',
        },
        line: '#E5E7EB',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        card: '0 4px 16px -4px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)',
        lift: '0 12px 30px -10px rgba(22, 163, 74, 0.16), 0 4px 12px -4px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};
