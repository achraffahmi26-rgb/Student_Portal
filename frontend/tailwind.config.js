/** @type {import('tailwindcss').Config} */
// Identity sampled from the real EMSI student login logo/page:
// lighter green #22A86E (lightened from #148a55), dark gray #575756, orange-red diamond #D73F16, white/off-white.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#22A86E',
          50: '#F0F7F1',
          100: '#E2F2E6',
          200: '#BFE3CC',
          600: '#22A86E',
          700: '#1B8F5E',
          800: '#177A50',
          900: '#126542',
          950: '#0D4F34',
        },
        accent: {
          DEFAULT: '#D73F16',
          dark: '#B93412',
          soft: '#FDECE7',
        },
        cream: '#F7F7F5',
        paper: '#FFFFFF',
        ink: '#1A1A1A',
        muted: '#575756',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Georgia', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(87,87,86,0.05), 0 8px 24px -12px rgba(87,87,86,0.18)',
        lift: '0 2px 4px rgba(87,87,86,0.06), 0 16px 36px -16px rgba(87,87,86,0.28)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
