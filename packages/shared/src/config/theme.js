/**
 * @file packages/shared/src/config/theme.js
 *
 * Design tokens — single source of truth for palette, typography, and radii.
 */

const theme = {
  colors: {
    navy: {
      950: '#040B15',
      900: '#071426',
      800: '#0D213B',
      700: '#142F52',
    },
    electric: '#0088FF',
    accentDark: '#0044AA',       // gradient endpoint for brand marks / primary buttons
    silver: '#DCE3EA',
    signal: '#F25C05',
    signalDark: '#C2410C',       // gradient endpoint for primary action / add button
    success: '#10B981',
    danger: '#EF4444',
    warning: '#F25C05',
    muted: '#94A3B8',
  },
  fontFamily: {
    heading: ['Rajdhani', 'sans-serif'],
    body: ['Montserrat', 'sans-serif'],
  },
  radius: {
    card: '1.5rem',
    pill: '9999px',
  },
};

module.exports = { theme };