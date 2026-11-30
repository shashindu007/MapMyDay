// MapMyDay · client/src/utils/dates.test.js
// Tests for the month grid and the arrow-key moves shared by the Dashboard and the Wallet's calendars.
// Steps 5.4, 5.8 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, expect, it } from 'vitest';
import { dayParts, formatDay, monthGrid, stepDay } from './dates';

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

describe('stepDay (arrow keys in a month calendar)', () => {
  const START = '2026-11-01';
  const END = '2026-11-30';
  const step = (day, key) => stepDay(day, key, START, END);

  it('moves a day with Left and Right, and a week with Up and Down', () => {
    expect(step('2026-11-15', 'ArrowRight')).toBe('2026-11-16');
    expect(step('2026-11-15', 'ArrowLeft')).toBe('2026-11-14');
    expect(step('2026-11-15', 'ArrowDown')).toBe('2026-11-22');
    expect(step('2026-11-15', 'ArrowUp')).toBe('2026-11-08');
  });

  it('Home and End go to the first and the last day', () => {
    expect(step('2026-11-15', 'Home')).toBe(START);
    expect(step('2026-11-15', 'End')).toBe(END);
  });

  it('never leaves the month: it stops at the first or last day', () => {
    expect(step('2026-11-01', 'ArrowLeft')).toBe(START);
    expect(step('2026-11-03', 'ArrowUp')).toBe(START);
    expect(step('2026-11-30', 'ArrowRight')).toBe(END);
    expect(step('2026-11-27', 'ArrowDown')).toBe(END);
  });

  it('knows the length of the month, leap years included', () => {
    expect(stepDay('2028-02-28', 'ArrowRight', '2028-02-01', '2028-02-29')).toBe('2028-02-29');
    expect(stepDay('2026-02-28', 'ArrowRight', '2026-02-01', '2026-02-28')).toBe('2026-02-28');
  });

  it('returns null for keys that are not calendar keys, so Enter and Tab keep their usual job', () => {
    for (const key of ['Enter', ' ', 'Tab', 'a', 'Escape']) expect(step('2026-11-15', key)).toBeNull();
  });
});

describe('dayParts (a calendar day read out in full)', () => {
  it('puts back together into exactly formatDay', () => {
    for (const day of ['2026-11-01', '2026-11-30', '2028-02-29']) {
      const { before, number, after } = dayParts(day);
      expect(before + number + after).toBe(formatDay(day));
    }
  });

  it('the visible part is only the number of the day', () => {
    expect(dayParts('2026-11-03').number).toMatch(/^0?3$/);
    expect(dayParts('2026-11-30').number).toBe('30');
  });
});
