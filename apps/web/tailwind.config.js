/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Tokens do Novo Tema (Apple Dark Premium)
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        text: 'var(--text)',
        'text-2': 'var(--text-2)',
        price: 'var(--price)',
        cta: 'var(--cta)',
        success: 'var(--success)',

        // Manter temporariamente os tokens legados para compatibilidade com painel do chefe/admin
        tappo: {
          red: '#EA1D2C',
          'red-hover': '#D91826',
          'red-dark': '#B81420',
          yellow: '#FFC700',
          'yellow-hover': '#E6B400',
          dark: '#141212',
          surface: '#1E1B1B',
          card: '#242020',
          border: '#332D2D',
          muted: '#8A8484',
          subtle: '#B8B2B2',
          canvas: '#141212',
          pure: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['-apple-system', '"SF Pro Display"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['-apple-system', '"SF Pro Display"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'solid-red': '0 4px 14px rgba(234, 29, 44, 0.35)',
        'solid-yellow': '0 4px 14px rgba(255, 199, 0, 0.35)',
        'apple-glass': 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 32px rgba(0, 0, 0, 0.35)',
      },
    },
  },
  plugins: [],
};
