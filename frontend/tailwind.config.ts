import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        // Paleta noturna ScoreVision (tema escuro)
        midnight: {
          950: '#060B16', // fundo da página
          900: '#0A1322', // header / navegação
          850: '#0E1626', // superfície de cards
          800: '#16233B', // superfície elevada / hover
          700: '#1F2C49', // bordas e divisores
          600: '#2A3D63',
        },
        // Destaque "ao vivo" — usar com parcimônia
        signal: {
          DEFAULT: '#FF6B1A',
          soft: '#FF8A50',
          deep: '#C24E0E',
        },
      },
      borderRadius: {
        'card': '0.875rem',
      },
      transitionDuration: {
        '150': '150ms',
      },
    },
  },
  plugins: [],
  darkMode: 'class',
}
export default config
