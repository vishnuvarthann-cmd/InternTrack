/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif']
      },
      colors: {
        navy: {
          900: '#172554',
          800: '#1E3A8A'
        },
        brand: {
          600: '#2563EB',
          700: '#1D4ED8',
          50: '#EFF6FF'
        },
        surface: '#FFFFFF',
        canvas: '#F8FAFC',
        ink: {
          primary: '#111827',
          secondary: '#64748B'
        },
        line: '#E2E8F0',
        status: {
          success: '#16A34A',
          warning: '#D97706',
          error: '#DC2626',
          info: '#2563EB'
        }
      },
      borderRadius: {
        card: '12px'
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.03)',
        elevated: '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 4px 10px -4px rgba(15, 23, 42, 0.04)'
      }
    }
  },
  plugins: []
};
