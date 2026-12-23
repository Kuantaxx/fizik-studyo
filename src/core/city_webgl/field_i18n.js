// Field modules register [Turkish, English] pairs alongside their own content.
// The app and the classroom server both start in Turkish.
let locale = 'tr';
const strings = new Map();
const formatters = new Map();

export function registerFieldStrings(entries) {
  for (const [key, pair] of Object.entries(entries)) strings.set(key, pair);
}

export function setFieldLocale(language) {
  locale = language === 'en' ? 'en' : 'tr';
  return locale;
}

export function getFieldLocale() {
  return locale;
}

export function t(key, values) {
  const pair = strings.get(key);
  const template = pair?.[locale === 'en' ? 1 : 0] ?? pair?.[0] ?? key;
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
}

export function fieldNumber(value, maximumFractionDigits = 3) {
  const key = locale + maximumFractionDigits;
  if (!formatters.has(key)) {
    formatters.set(key, new Intl.NumberFormat(locale, { maximumFractionDigits }));
  }
  return formatters.get(key).format(value);
}
