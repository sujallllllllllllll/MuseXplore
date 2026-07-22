/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
        accent: {
          50:  '#fffbeb',
          100: '#fef3c7',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        surface: {
          light: '#f8f8fc',
          dark:  '#0d0d1a',
        },
        museum: {
          dark:  '#0d0d1a',
          mid:   '#181828',
          card:  '#1e2030',    /* rich dark card background — key for contrast */
        },
        /* Explicit dark-mode text scale — WCAG AA compliant */
        dark: {
          text: {
            primary:   '#f1f5f9',   /* slate-100  — headings */
            secondary: '#cbd5e1',   /* slate-300  — body text */
            muted:     '#94a3b8',   /* slate-400  — captions / labels */
            faint:     '#64748b',   /* slate-500  — dividers only */
          },
        },
      },
      fontSize: {
        'acc-sm':   '0.875rem',
        'acc-base': '1rem',
        'acc-lg':   '1.25rem',
      },
      letterSpacing: {
        museum: '0.08em',
      },
      boxShadow: {
        museum: '0 4px 32px rgba(99, 102, 241, 0.18)',
        glow:   '0 0 40px rgba(99, 102, 241, 0.25)',
      },
    },
  },
  plugins: [],
};
