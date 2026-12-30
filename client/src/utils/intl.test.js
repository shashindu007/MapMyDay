// MapMyDay · client/src/utils/intl.test.js
// Tests for the kept date and number tools: the same answers as before, and made only once.
// UI-16 · docs/design/UI-16-final-check.md

import { describe, expect, it, vi } from 'vitest';
import { formatMonth, wallTime } from './dates';
import { dateFormat, numberFormat } from './intl';

describe('kept formatters', () => {
  it('makes each one once', () => {
    const made = vi.spyOn(Intl, 'DateTimeFormat');
    const moment = new Date('2026-12-30T10:00:00Z');
    for (let i = 0; i < 50; i++) wallTime('Asia/Tokyo', moment);
    expect(made).toHaveBeenCalledTimes(1);
    made.mockRestore();
  });

  it('does not mix up timezones, languages or options', () => {
    const moment = new Date('2026-12-30T20:00:00Z');
    expect(wallTime('Asia/Colombo', moment)).toBe('2026-12-31T01:30');
    expect(wallTime('America/New_York', moment)).toBe('2026-12-30T15:00');
    expect(wallTime('Asia/Colombo', moment)).toBe('2026-12-31T01:30');
    const day = new Date('2026-12-30T00:00:00Z');
    expect(dateFormat('en', { month: 'long', timeZone: 'UTC' }).format(day)).toBe('December');
    expect(dateFormat('de', { month: 'long', timeZone: 'UTC' }).format(day)).toBe('Dezember');
    expect(numberFormat('en', { minimumFractionDigits: 2 }).format(1)).toBe('1.00');
    expect(numberFormat('en', {}).format(1)).toBe('1');
  });

  it('still throws for something the browser does not know, every time', () => {
    expect(() => dateFormat('en', { timeZone: 'Mars/Base' })).toThrow(RangeError);
    expect(() => dateFormat('en', { timeZone: 'Mars/Base' })).toThrow(RangeError);
    expect(wallTime('Mars/Base', new Date(2026, 0, 2, 3, 4))).toBe('2026-01-02T03:04');
  });
});

describe('formatMonth', () => {
  it('names the month and the year, whatever the timezone of this computer', () => {
    expect(formatMonth('2026-12')).toMatch(/2026/);
    expect(formatMonth('2026-12')).not.toBe(formatMonth('2026-11'));
  });
});
