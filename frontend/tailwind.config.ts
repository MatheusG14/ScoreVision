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
        // Identidade ScoreVision — tema claro
        paper: '#F8FAFC',   // fundo da página
        ink: '#0B2A4A',     // texto e títulos (azul-marinho)
        muted: '#475569',   // texto secundário
        line: '#E2E8F0',    // bordas
        brand: {
          DEFAULT: '#0284C7', // ações, abas, item ativo
          deep: '#0369A1',    // links e textos azuis pequenos
        },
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
        // Paleta noturna ScoreVision (tema escuro) — base azul-marinho
        midnight: {
          950: '#0B2A4A', // fundo da página
          900: '#103257', // header / navegação
          850: '#15406B', // superfície de cards
          800: '#1B4D80', // superfície elevada / hover
          700: '#25639E', // bordas e divisores
          600: '#2F7AB8',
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
