// MapMyDay · client/src/utils/intl.js
// The browser's own tools for dates and numbers, each made once and then kept.
// UI-16 · docs/design/UI-16-final-check.md

// Making one is slow (the browser looks up all the rules of a language), using it is fast. Today asked
// for a new one on every drawing, and that was a tenth of the work of the page on a slow phone.
const kept = new Map();
const keep = (Kind, locale, options) => {
  const key = `${Kind.name} ${locale} ${JSON.stringify(options)}`;
  if (!kept.has(key)) kept.set(key, new Kind(locale, options)); // throws for an unknown timezone or currency, as before
  return kept.get(key);
};

// locale: undefined means the language of the browser.
export const dateFormat = (locale, options) => keep(Intl.DateTimeFormat, locale, options);
export const numberFormat = (locale, options) => keep(Intl.NumberFormat, locale, options);
