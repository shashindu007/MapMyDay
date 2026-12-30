// MapMyDay · client/src/utils/streak.test.js
// Tests for streak.js: every rule of the streak, its words, and the days that get a stamp.
// UI-12 · docs/design/UI-12-streaks-and-stamps.md

import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { STAMP_DAYS, dayKind, stampsOf, streakOf, streakWords, withToday } from './streak';

const TODAY = '2026-12-31';
// One letter for each day, the last one is today: D done, R rest day, M planned but nothing done.
const DAYS = { D: { total: 3, completed: 1 }, R: { total: 0, completed: 0 }, M: { total: 3, completed: 0 } };
const rowsOf = (letters) =>
  [...letters].map((letter, i) => ({ date: addDays(TODAY, i - letters.length + 1), focus_sessions: 0, ...DAYS[letter] }));
const streak = (letters) => streakOf(rowsOf(letters), TODAY);

describe('dayKind', () => {
  const row = (fields) => ({ date: TODAY, total: 0, completed: 0, focus_sessions: 0, ...fields });

  it('counts a day with one thing done, or a focus session', () => {
    expect(dayKind(row({ total: 5, completed: 1 }))).toBe('done');
    expect(dayKind(row({ focus_sessions: 1 }))).toBe('done');
  });

  it('counts routine steps without a time', () => {
    expect(dayKind(row({ routine_total: 2, routine_completed: 1 }))).toBe('done');
    expect(dayKind(row({ routine_total: 2, routine_completed: 0 }))).toBe('missed');
  });

  it('knows a rest day from a missed one', () => {
    expect(dayKind(row())).toBe('rest');
    expect(dayKind(row({ total: 1 }))).toBe('missed');
  });
});

describe('streakOf', () => {
  it('counts days with something done', () => {
    expect(streak('RDDD')).toMatchObject({ current: 3, best: 3, atLeast: false });
  });

  it('a rest day does not count and does not break it', () => {
    expect(streak('RDDRRD').current).toBe(3);
  });

  it('forgives one missed day in 7', () => {
    expect(streak('RDDMD').current).toBe(3);
  });

  it('a second missed day in 7 ends it, and the best one stays', () => {
    expect(streak('RDDDMDMR')).toMatchObject({ current: 0, best: 4 });
    expect(streak('RDDDMDMD')).toMatchObject({ current: 1, best: 4 });
    expect(streak('RDDDMMD')).toMatchObject({ current: 1, best: 3 });
  });

  it('counts the 7 days exactly', () => {
    expect(streak('RDMDDDDDMD').current).toBe(1); // 6 days apart: both in the same 7 days
    expect(streak('RDMDDDDDDMD').current).toBe(8); // 7 days apart
  });

  it('a new streak starts with its forgiven day unused', () => {
    expect(streak('RDDMMDMD').current).toBe(2);
  });

  it('today can count, but never break it', () => {
    expect(streak('RDDM')).toMatchObject({ current: 2, today: 'missed' });
    expect(streak('RDMDM').current).toBe(2); // yesterday's week already used the forgiven day
    expect(streak('RDDD')).toMatchObject({ current: 3, today: 'done' });
  });

  it('says when it may be longer than the data', () => {
    expect(streak('DDDD').atLeast).toBe(true);
    expect(streak('DMMD').atLeast).toBe(false);
  });

  it('is empty for a new user', () => {
    expect(streak('RRRR')).toEqual({ current: 0, best: 0, atLeast: false, today: 'rest' });
  });
});

describe('withToday', () => {
  it('Complete adds the day at once, and Undo takes it back', () => {
    const rows = rowsOf('RDDM');
    const after = (completed) => streakOf(withToday(rows, { date: TODAY, total: 3, completed }), TODAY).current;
    expect([after(0), after(1), after(0)]).toEqual([2, 3, 2]);
  });

  it('keeps a focus session of today, and works just after midnight', () => {
    const rows = rowsOf('RDDR').map((row) => (row.date === TODAY ? { ...row, focus_sessions: 1 } : row));
    expect(streakOf(withToday(rows, { date: TODAY, total: 0, completed: 0 }), TODAY).current).toBe(3);
    const tomorrow = addDays(TODAY, 1);
    expect(streakOf(withToday(rows, { date: tomorrow, total: 2, completed: 0 }), tomorrow).current).toBe(3);
  });
});

describe('streakWords', () => {
  const words = (letters) => streakWords(streak(letters));

  it('gives a new user a start, not "0 days"', () => {
    expect(words('RRR').title).toBe('Your course starts here');
  });

  it('shows the best streak and a new start after an end', () => {
    expect(words('RDDDMMM')).toEqual({ title: 'A new course starts here', note: 'Finish one thing today, and it is day 1. Your best so far: 3 days.' });
  });

  it('says one day and many days right', () => {
    expect(words('RRD').title).toBe('1 day on course');
    expect(words('RDD').title).toBe('2 days on course');
    expect(words('DDD').title).toBe('3+ days on course');
  });

  it('never blames the user', () => {
    for (const letters of ['RRR', 'RRD', 'RDM', 'RDR', 'RDDDMMM', 'RDDDMMD', 'DDDD']) {
      const { title, note } = words(letters);
      expect(`${title} ${note}`).not.toMatch(/\b(lost|lose|broke|broken|failed|missed|0 days?)\b/i);
    }
  });
});

describe('stampsOf', () => {
  const day = (ago, fields) => ({ date: addDays(TODAY, -ago), total: 0, completed: 0, focus_sessions: 0, ...fields });

  it('gives a stamp only when everything is done, the newest first', () => {
    const rows = [day(3, { total: 2, completed: 2 }), day(2, { total: 2, completed: 1 }), day(1), day(0, { total: 1, completed: 1 })];
    expect(stampsOf(rows, TODAY)).toEqual([{ date: TODAY, total: 1 }, { date: '2026-12-28', total: 2 }]);
  });

  it('waits for the routine steps without a time', () => {
    expect(stampsOf([day(0, { total: 1, completed: 1, routine_total: 1, routine_completed: 0 })], TODAY)).toEqual([]);
    expect(stampsOf([day(0, { total: 1, completed: 1, routine_total: 1, routine_completed: 1 })], TODAY)).toEqual([{ date: TODAY, total: 2 }]);
  });

  it('covers exactly 12 weeks', () => {
    const full = { total: 1, completed: 1 };
    expect(stampsOf([day(STAMP_DAYS, full), day(STAMP_DAYS - 1, full)], TODAY)).toHaveLength(1);
  });
});
