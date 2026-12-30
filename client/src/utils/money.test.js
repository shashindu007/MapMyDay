// MapMyDay · client/src/utils/money.test.js
// Tests for parseMoney and formatMoney.
// Step 5.1 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, expect, it } from 'vitest';
import { DEFAULT_CURRENCY, amountExample, centsToText, currencyDecimals, formatMoney, formatMoneyShort, isCurrency, parseMoney, readAmount } from './money';

// Intl puts a no-break space (U+00A0) between 'LKR' and the number. Make it a normal space,
// so the expected text in each test is easy to type and read.
const show = (...args) => formatMoney(...args).replaceAll(' ', ' ');

describe('why we do this', () => {
  it('multiplying by 100 is NOT exact', () => {
    expect(19.99 * 100).not.toBe(1999);
    expect(0.1 + 0.2).not.toBe(0.3);
  });
});

describe('currencyDecimals', () => {
  it('knows how many digits come after the dot', () => {
    expect(currencyDecimals('LKR')).toBe(2);
    expect(currencyDecimals('USD')).toBe(2);
    expect(currencyDecimals('JPY')).toBe(0);
    expect(currencyDecimals('KWD')).toBe(3);
  });

  it('is null for a code that is not a currency', () => {
    expect(currencyDecimals('XYZ1')).toBeNull();
    expect(isCurrency('XYZ1')).toBe(false);
    expect(isCurrency(undefined)).toBe(false);
    expect(isCurrency('LKR')).toBe(true);
  });
});

describe('parseMoney', () => {
  it('the guide checks: 19.99 is exactly 1999, abc is null', () => {
    expect(parseMoney('19.99')).toBe(1999);
    expect(parseMoney('abc')).toBeNull();
  });

  it('uses LKR when no currency is given', () => {
    expect(DEFAULT_CURRENCY).toBe('LKR');
    expect(parseMoney('1,234.50')).toBe(parseMoney('1,234.50', 'LKR'));
  });

  it.each([
    ['1,234.50', 123450],
    ['1,234.5', 123450],
    ['1234.50', 123450],
    ['7', 700],
    ['7.', 700],
    ['0.05', 5],
    ['.5', 50],
    ['0', 0],
    ['  42.10  ', 4210],
    ['1,000,000', 100000000],
  ])('LKR %j -> %i', (text, cents) => {
    expect(parseMoney(text, 'LKR')).toBe(cents);
  });

  it('gives a whole number for every amount from 0.00 to 99.99', () => {
    for (let cents = 0; cents < 10000; cents++) {
      const text = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
      expect(parseMoney(text)).toBe(cents);
    }
  });

  it.each([
    [''],
    ['   '],
    ['.'],
    ['abc'],
    ['12abc'],
    ['-5'],
    ['+5'],
    ['1.2.3'],
    ['12,34'], // 12.34 in much of Europe: too risky to guess
    ['1,23,456'],
    [',123'],
    ['1,234,'],
    ['19.999'], // more digits than LKR has
    ['LKR 5'],
    ['1e3'],
    ['5 000'],
  ])('refuses %j', (text) => {
    expect(parseMoney(text, 'LKR')).toBeNull();
  });

  it('refuses things that are not text', () => {
    expect(parseMoney(19.99)).toBeNull();
    expect(parseMoney(null)).toBeNull();
    expect(parseMoney(undefined)).toBeNull();
  });

  it('yen has no decimals: 1234 yen is 1234 units', () => {
    expect(parseMoney('1,234', 'JPY')).toBe(1234);
    expect(parseMoney('1234.', 'JPY')).toBe(1234);
    expect(parseMoney('5.5', 'JPY')).toBeNull();
  });

  it('dinar has 3 decimals', () => {
    expect(parseMoney('1.5', 'KWD')).toBe(1500);
    expect(parseMoney('1.234', 'KWD')).toBe(1234);
  });

  it('refuses an unknown currency', () => {
    expect(parseMoney('5', 'XYZ1')).toBeNull();
  });

  it('refuses amounts too big to store exactly', () => {
    expect(parseMoney('90071992547409.91')).toBe(Number.MAX_SAFE_INTEGER);
    expect(parseMoney('90071992547409.92')).toBeNull();
  });
});

describe('centsToText', () => {
  it('moves the dot back, with no commas', () => {
    expect(centsToText(123450, 'LKR')).toBe('1234.50');
    expect(centsToText(5, 'LKR')).toBe('0.05');
    expect(centsToText(0, 'LKR')).toBe('0.00');
    expect(centsToText(-250, 'LKR')).toBe('-2.50');
    expect(centsToText(1234, 'JPY')).toBe('1234');
    expect(centsToText(1500, 'KWD')).toBe('1.500');
  });

  it('round trip: parseMoney(centsToText(x)) gives x back', () => {
    for (const cents of [0, 1, 9, 10, 99, 100, 1999, 123450, Number.MAX_SAFE_INTEGER]) {
      expect(parseMoney(centsToText(cents))).toBe(cents);
    }
  });

  it('throws for a number that is not whole cents', () => {
    expect(() => centsToText(12.5)).toThrow(TypeError);
    expect(() => centsToText(Number.NaN)).toThrow(TypeError);
    expect(() => centsToText('100')).toThrow(TypeError);
  });
});

describe('formatMoney', () => {
  it('shows cents as money with Intl.NumberFormat', () => {
    expect(show(123450, 'LKR', 'en-US')).toBe('LKR 1,234.50');
    expect(show(5, 'LKR', 'en-US')).toBe('LKR 0.05');
    expect(show(0, 'LKR', 'en-US')).toBe('LKR 0.00');
    expect(show(-250, 'LKR', 'en-US')).toBe('-LKR 2.50');
    expect(show(1999, 'USD', 'en-US')).toBe('$19.99');
  });

  it('yen: 1234 units are ¥1,234, with no decimals', () => {
    expect(show(1234, 'JPY', 'en-US')).toBe('¥1,234');
  });

  it('follows the language: German uses a comma for decimals', () => {
    expect(show(123450, 'EUR', 'de-DE')).toBe('1.234,50 €');
  });

  it('is exact even for very big amounts', () => {
    expect(show(Number.MAX_SAFE_INTEGER, 'LKR', 'en-US')).toBe('LKR 90,071,992,547,409.91');
  });

  it('falls back to LKR for an unknown currency', () => {
    expect(show(100, 'XYZ1', 'en-US')).toBe('LKR 1.00');
  });

  it('throws for a number that is not whole cents', () => {
    expect(() => formatMoney(19.99)).toThrow(TypeError);
  });
});

describe('readAmount and amountExample (the forms)', () => {
  it('gives whole cents, or a message to show', () => {
    expect(readAmount('1,250.50', 'LKR')).toEqual({ cents: 125050 });
    expect(readAmount('abc', 'LKR')).toEqual({ error: 'Enter an amount like 1,250.50' });
    expect(readAmount('0', 'LKR')).toEqual({ error: 'The amount must be more than 0' });
    expect(readAmount('', 'LKR').error).toBeDefined();
  });

  it('a comma before the cents: says what to type, and does not guess (UI-13)', () => {
    expect(readAmount('12,50', 'LKR')).toEqual({ error: 'Use a point before the cents: 12.50' });
    expect(readAmount('1234,5', 'LKR')).toEqual({ error: 'Use a point before the cents: 1234.5' });
    expect(readAmount('1,250', 'LKR')).toEqual({ cents: 125000 }); // a comma for the thousands is fine
    expect(readAmount('12,50', 'JPY')).toEqual({ error: 'Enter an amount like 1,250' }); // yen have no cents
  });

  it('the example follows the currency', () => {
    expect(amountExample('LKR')).toBe('1,250.50');
    expect(amountExample('JPY')).toBe('1,250');
    expect(amountExample('KWD')).toBe('1,250.500');
    expect(readAmount('5.5', 'JPY')).toEqual({ error: 'Enter an amount like 1,250' });
  });
});

describe('formatMoneyShort (calendar cells)', () => {
  it('three digits at most, no currency', () => {
    expect(formatMoneyShort(123450, 'LKR', 'en-US')).toBe('1.23K');
    expect(formatMoneyShort(50000, 'LKR', 'en-US')).toBe('500');
    expect(formatMoneyShort(1999, 'LKR', 'en-US')).toBe('20');
    expect(formatMoneyShort(5, 'LKR', 'en-US')).toBe('0.05');
    expect(formatMoneyShort(123456700, 'LKR', 'en-US')).toBe('1.23M');
  });

  it('yen: 1234 units is 1.23K', () => {
    expect(formatMoneyShort(1234, 'JPY', 'en-US')).toBe('1.23K');
  });
});
