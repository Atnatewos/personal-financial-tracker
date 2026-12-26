/**
 * Tailwind configuration — config-driven, importing design tokens from the
 * shared package so palette, fonts and radii stay in one place across
 * backend (CSV headers, etc.) and frontend.
 */

const { theme } = require('../../packages/shared/src/config/theme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: theme.colors.navy,
        electric: theme.colors.electric,
        silver: theme.colors.silver,
        signal: theme.colors.signal,
      },
      fontFamily: theme.fontFamily,
      borderRadius: theme.radius,
    },
  },
  plugins: [],
};