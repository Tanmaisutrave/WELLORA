/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#173D35',
          50: '#E8F0EE',
          100: '#DCECE3',
          200: '#B8D9CC',
          300: '#8DC2B0',
          400: '#62AA93',
          500: '#477C70',
          600: '#366058',
          700: '#2A4A43',
          800: '#1E3831',
          900: '#173D35',
        },
        teal: {
          DEFAULT: '#477C70',
          light: '#DCECE3',
        },
        ivory: '#F7F7F2',
        mint: '#DCECE3',
        forest: '#173D35',
        'main-text': '#202923',
        'secondary-text': '#758078',
        border: '#E4E9E4',
        warning: '#E8A44A',
        error: '#D96A6A',
        success: '#5C9B78',
      },
      fontFamily: {
        heading: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(23,61,53,0.08), 0 1px 2px rgba(23,61,53,0.04)',
        'card-hover': '0 4px 12px rgba(23,61,53,0.12), 0 2px 4px rgba(23,61,53,0.06)',
        sidebar: '2px 0 8px rgba(23,61,53,0.08)',
        dropdown: '0 4px 16px rgba(23,61,53,0.12)',
      },
    },
  },
  plugins: [],
}
