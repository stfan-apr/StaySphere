/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F7F3',
        sand: '#F1EFE9',
        charcoal: '#252525',
        muted: '#777777',
        accent: '#FF7138',
        'accent-hover': '#EE5F26',
        coral: '#FF936C',
        border: '#EAE8E2',
        success: '#2E9B70',
        warning: '#E9A23B',
        danger: '#D9534F',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"DM Sans"', '"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(37, 37, 37, 0.04), 0 4px 14px rgba(37, 37, 37, 0.03)',
        elevated: '0 8px 30px rgba(37, 37, 37, 0.08)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
