/**
 * PostCSS configuration for the web app.
 *
 * - `postcss-import` resolves CSS `@import` statements *before* Tailwind runs,
 *   so `@layer components { ... }` in imported files pairs correctly with the
 *   `@tailwind components` directive in `globals.css`.
 * - `tailwindcss` expands @tailwind + @layer.
 * - `autoprefixer` adds vendor prefixes.
 */

module.exports = {
  plugins: {
    'postcss-import': {},
    tailwindcss: {},
    autoprefixer: {},
  },
};