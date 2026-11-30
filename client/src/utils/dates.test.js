// MapMyDay · client/src/utils/dates.test.js
// Tests for the month grid shared by the Dashboard and the Wallet's spending calendar.
// Step 5.4 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, expect, it } from 'vitest';
import { monthGrid } from './dates';

const weekday = (day) => new Date(`${day}T00:00:00Z`).getUTCDay();

describe('monthGrid', () => {
  it('starts on a Sunday, ends on a Saturday, whole weeks only', () => {
    for (const month of ['2026-11', '2026-02', '2027-08', '2028-02', '2026-12']) {
      const days = monthGrid(month);
      expect(weekday(days[0])).toBe(0);
      expect(weekday(days.at(-1))).toBe(6);
      expect(days.length % 7).toBe(0);
    }
  });

  it('holds every day of the month, in order, with no gaps', () => {
    const days = monthGrid('2026-11');
    const inside = days.filter((d) => d.startsWith('2026-11'));
    expect(inside).toHaveLength(30);
    expect(inside[0]).toBe('2026-11-01');
    expect(inside.at(-1)).toBe('2026-11-30');
  });

  it('November 2026 starts on a Sunday: no days from October', () => {
    expect(monthGrid('2026-11')[0]).toBe('2026-11-01');
    expect(monthGrid('2026-11')).toHaveLength(35);
  });

  it('February 2026 fits in exactly 4 weeks (starts Sunday, 28 days)', () => {
    expect(monthGrid('2026-02')).toHaveLength(28);
  });

  it('a month that needs 6 weeks: August 2026 starts on a Saturday', () => {
    const days = monthGrid('2026-08');
    expect(days).toHaveLength(42);
    expect(days[0]).toBe('2026-07-26');
  });

  it('leap year: February 2028 has 29 days', () => {
    expect(monthGrid('2028-02').filter((d) => d.startsWith('2028-02'))).toHaveLength(29);
  });
});
