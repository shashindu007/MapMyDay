// MapMyDay · client/src/utils/money.js
// parseMoney and formatMoney with whole-number cents.
// Steps 5.1, UI-16 · Week 5 · docs/FILE-STRUCTURE.md

import { numberFormat } from './intl';

// THE BIG IDEA: a computer cannot store most decimals exactly. In JavaScript
//   0.1 + 0.2   is 0.30000000000000004
//   19.99 * 100 is 1998.9999999999998
// So money is ALWAYS a whole number of the currency's smallest unit ("cents"): LKR 19.99 is 1999.
// Whole numbers are exact, so totals never drift by a cent.
//
// We never turn text into cents by multiplying by 100. We cut the text at the dot and glue the
// digits together: '19.99' -> '19' + '99' -> 1999. And for display we glue the dot back in.
// Pure functions: same input, same answer, no clock, no network. Tested in money.test.js.

// The user's currency arrives with Step 5.2. Until then, and for anything odd, this one is used.
export const DEFAULT_CURRENCY = 'LKR';

// How many digits after the dot a currency has: LKR and USD 2, JPY (yen) 0, KWD (dinar) 3.
// The browser knows every currency, so we ask it instead of keeping our own list.
// null for a code that is not a currency, such as 'XYZ1'.
export const currencyDecimals = (currency) => {
  try {
    return numberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    return null; // Intl throws a RangeError for an unknown code
  }
};

export const isCurrency = (currency) => typeof currency === 'string' && currencyDecimals(currency) !== null;

// What a person may type: digits, with an optional dot and digits after it.
// Commas are allowed only as thousands separators in the right places: '1,234.50' yes,
// '12,34' no. ('12,34' means 12.34 in much of Europe, so guessing would be dangerous.)
const MONEY_TEXT = /^(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/;

// '1,234.50' -> 123450 (in LKR). The answer is a whole number, or null when the text is not money.
// null, not 0: "abc" is a mistake to show to the user, not a free expense.
// Refused: empty text, letters, minus signs, '1.2.3', badly placed commas, and more digits after
// the dot than the currency has ('19.999' in LKR, '5.5' in yen). We refuse instead of rounding,
// so the amount saved is always exactly the amount typed.
export const parseMoney = (text, currency = DEFAULT_CURRENCY) => {
  if (typeof text !== 'string') return null;
  const decimals = currencyDecimals(currency);
  if (decimals === null) return null;

  const match = MONEY_TEXT.exec(text.trim());
  if (!match) return null;
  const whole = match[1].replaceAll(',', '');
  const fraction = match[2] ?? '';
  if (whole === '' && fraction === '') return null; // '' or '.' alone
  if (fraction.length > decimals) return null;

  // '19' + '99' = '1999'. '7' + '00' = '700'. '.5' -> '0' + '50' = '050' -> 50.
  const cents = Number((whole || '0') + fraction.padEnd(decimals, '0'));
  // Bigger than 9,007,199,254,740,991 cannot be stored exactly as a JavaScript number.
  return Number.isSafeInteger(cents) ? cents : null;
};

// 123450 -> '1234.50' (LKR), 1234 -> '1234' (JPY), -5 -> '-0.05'. Plain digits, no commas.
// Exact: it moves the dot in the text, never divides. Used by formatMoney, and to fill an edit form.
export const centsToText = (cents, currency = DEFAULT_CURRENCY) => {
  if (!Number.isSafeInteger(cents)) throw new TypeError(`Money must be a whole number of cents, got ${cents}`);
  const decimals = currencyDecimals(currency) ?? currencyDecimals(DEFAULT_CURRENCY);
  const sign = cents < 0 ? '-' : '';
  const digits = String(Math.abs(cents)).padStart(decimals + 1, '0'); // 5 -> '005'
  if (decimals === 0) return sign + digits;
  return `${sign}${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
};

// 123450 -> 'LKR 1,234.50' (in English; other languages write it their own way).
// Intl.NumberFormat knows each language's symbols, separators and decimals. It is given a
// decimal TEXT, not a number, so nothing is divided and nothing can be rounded wrongly.
// locale: undefined means the browser's language. Tests pass 'en-US' to get a fixed answer.
// A number that is not whole cents is a bug in our code, so it throws instead of showing a wrong amount.
export const formatMoney = (cents, currency = DEFAULT_CURRENCY, locale = undefined) => {
  const code = isCurrency(currency) ? currency : DEFAULT_CURRENCY;
  return numberFormat(locale, { style: 'currency', currency: code }).format(centsToText(cents, code));
};

// ---------- For forms (Step 5.3) ----------

// An example amount in the user's currency, for the hint and the error: '1,250.50', or '1,250' for yen.
export const amountExample = (currency) => {
  const decimals = currencyDecimals(currency) ?? 2;
  return decimals === 0 ? '1,250' : `1,250.${'5'.padEnd(decimals, '0')}`;
};

// Reads what the user typed as whole cents. { cents } or { error }.
// parseMoney never multiplies by 100, and gives null (not 0) for anything that is not money.
export const readAmount = (text, currency) => {
  const cents = parseMoney(text, currency);
  // '12,50' is how much of Europe writes 12.50. We do not guess, but we can say what to type (UI-13).
  if (cents === null && currencyDecimals(currency) > 0 && /^\d+,\d{1,2}$/.test(text.trim())) {
    return { error: `Use a point before the cents: ${text.trim().replace(',', '.')}` };
  }
  if (cents === null) return { error: `Enter an amount like ${amountExample(currency)}` };
  if (cents < 1) return { error: 'The amount must be more than 0' };
  return { cents };
};

// ---------- For small spaces (Step 5.4) ----------

// 123450 (LKR) -> '1.23K', 50000 -> '500', 1999 -> '20'. No currency, three digits at most:
// for a calendar cell, where 'LKR 1,234.50' does not fit. Always show the full amount nearby
// (a label or a title), because this one is rounded. Display only: never read it back.
export const formatMoneyShort = (cents, currency = DEFAULT_CURRENCY, locale = undefined) =>
  numberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 }).format(centsToText(cents, isCurrency(currency) ? currency : DEFAULT_CURRENCY));

// ---------- The currencies a user can choose (Step 5.5) ----------

// The same list as CURRENCIES in server/src/models/User.js. The server refuses any other code.
export const CURRENCIES = ['LKR', 'USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'SGD', 'AED'];

// 'LKR' -> 'Sri Lankan Rupee', in the language of the browser. The code itself if the browser cannot say.
export const currencyName = (code, locale = undefined) => {
  try {
    return new Intl.DisplayNames(locale, { type: 'currency' }).of(code) ?? code;
  } catch {
    return code;
  }
};
