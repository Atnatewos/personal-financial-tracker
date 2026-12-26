/**
 * i18n loader.
 *
 * `getDictionary(lang)` returns the full dictionary for a supported language,
 * falling back to `en` for unknown codes.
 *
 * Dictionaries are composed per-locale by merging the 11 namespaces — so
 * adding a key is a one-line edit inside the relevant namespace file, and the
 * namespace stays easy to review in isolation.
 */

const FALLBACK_LANG = 'en';
const SUPPORTED_LANGS = Object.freeze(['en', 'am']);

/**
 * @param {string} lang
 * @returns {object}
 */
function getDictionary(lang) {
  const code = SUPPORTED_LANGS.includes(lang) ? lang : FALLBACK_LANG;
  // eslint-disable-next-line global-require, import/no-dynamic-require
  return require(`./locales/${code}/index.js`);
}

module.exports = { getDictionary, SUPPORTED_LANGS, FALLBACK_LANG };