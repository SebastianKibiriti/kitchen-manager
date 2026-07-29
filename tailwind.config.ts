import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f7fb',
          100: '#e1eff7',
          200: '#c3deef',
          300: '#a5cde7',
          400: '#87bcdf',
          500: '#4B9FBF',
          600: '#3a7fa0',
          700: '#2a5f7f',
          800: '#1a3f5e',
          900: '#0a1f3d',
        },
        'silver-blue': '#4B9FBF',
      },
      fontFamily: {
        sans: ['system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
