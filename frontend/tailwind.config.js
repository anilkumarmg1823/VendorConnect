/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#166534',
          dark: '#14532d',
          light: '#15803d',
          foreground: '#ffffff',
        },
        secondary: {
          DEFAULT: '#ea580c',
          dark: '#c2410c',
          light: '#f97316',
          foreground: '#ffffff',
        },
        accent: {
          DEFAULT: '#dcfce7',
          foreground: '#14532d',
        },
        surface: '#f8faf8',
        charcoal: '#1f2937',
        muted: {
          DEFAULT: '#f1f5f2',
          foreground: '#4b5563',
        },
        destructive: {
          DEFAULT: '#dc2626',
          foreground: '#ffffff',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Kannada', 'system-ui', 'sans-serif'],
        kannada: ['Noto Sans Kannada', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      boxShadow: {
        card: '0 1px 3px rgba(22, 101, 52, 0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 10px 25px -5px rgba(22, 101, 52, 0.12), 0 4px 10px -2px rgba(0,0,0,0.05)',
      },
    },
  },
  plugins: [],
};
