/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040B1A',
          900: '#07142C',
          800: '#0B1F42',
          700: '#102B5C',
          600: '#1A3E7A',
        },
        city: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          400: '#38BDF8',
          500: '#2563EB',
          600: '#1D4ED8',
          700: '#1E40AF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 24px 60px -15px rgba(2, 12, 34, 0.55)',
        card: '0 4px 20px -6px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
