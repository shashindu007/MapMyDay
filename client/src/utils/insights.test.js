// MapMyDay · client/src/utils/insights.test.js
// Tests for the sentences over the charts: never more than the numbers show.
// UI-14 · docs/design/UI-14-insights.md

import { describe, expect, it } from 'vitest';
import {
  categoryResult, completionResult, drawnDays, focusCategoryResult, focusDayResult, focusWeekResult, hoursResult, isAlone, linePoints, minuteStep,
} from './insights';

const TODAY = '2026-12-30';
// plans('4/4', '-', '1/2') -> days that end today. '-' is a free day.
const plans = (...texts) =>
  texts.map((text, i) => {
    const [completed, total] = text === '-' ? [0, 0] : text.split('/').map(Number);
    const date = `2026-12-${String(30 - texts.length + 1 + i).padStart(2, '0')}`;
    return { date, total, completed, completion_rate: total ? Math.round((completed * 100) / total) : 0 };
  });

describe('the line of the plans', () => {
  it('a free day is a gap, and a day with nothing done is 0%', () => {
    expect(linePoints(plans('2/4', '-', '0/3', '3/3', '-'), TODAY)).toEqual([50, null, 0, 100, null]);
  });

  it('today joins when everything is done', () => {
    expect(linePoints(plans('2/4', '1/4'), TODAY)).toEqual([50, null]);
    expect(linePoints(plans('2/4', '4/4'), TODAY)).toEqual([50, 100]);
    expect(drawnDays(plans('0/1'), TODAY)).toEqual([]);
  });

  it('isAlone finds the days that need a dot', () => {
    const points = [50, null, 40, null, 10, 20, null, 0];
    expect(points.map((_, i) => isAlone(points, i))).toEqual([true, false, true, false, false, false, false, true]);
  });
});

describe('completionResult', () => {
  it('too few days: no sentence', () => {
    expect(completionResult(plans('4/4', '4/4', '4/4', '4/4', '1/4'), TODAY)).toBe(null); // today does not count
    expect(completionResult([], TODAY)).toBe(null);
  });

  it('the percent of the days in the line', () => {
    expect(completionResult(plans('3/4', '3/4', '-', '3/4', '3/4', '3/4', '0/9'), TODAY)).toBe('You finished 75% of your plan');
  });

  it('clearly better in the second half', () => {
    expect(completionResult(plans('1/4', '1/4', '2/4', '3/4', '3/4', '4/4', '0/1'), TODAY)).toBe('You finish more of your plan than before');
  });

  it('under half, or worse than before: the plain title, no blame', () => {
    expect(completionResult(plans('1/4', '1/4', '1/4', '1/4', '1/4', '-'), TODAY)).toBe(null);
    expect(completionResult(plans('4/4', '4/4', '4/4', '1/4', '1/4', '1/4', '-'), TODAY)).toBe('You finished 63% of your plan');
  });
});

describe('hoursResult', () => {
  const hours = (counts) => Array.from({ length: 24 }, (_, hour) => ({ hour, completed: counts[hour] ?? 0 }));

  it('names the two best hours', () => {
    expect(hoursResult(hours({ 9: 6, 10: 5, 15: 2 }))).toBe('You finish most between 09:00 and 11:00');
  });

  it('everything in one hour: only that hour', () => {
    expect(hoursResult(hours({ 9: 12 }))).toBe('You finish most between 09:00 and 10:00');
    expect(hoursResult(hours({ 0: 12 }))).toBe('You finish most between 00:00 and 01:00');
    expect(hoursResult(hours({ 23: 12 }))).toBe('You finish most between 23:00 and 24:00');
  });

  it('too few, a tie, or nearly a tie: no sentence', () => {
    expect(hoursResult(hours({ 9: 9 }))).toBe(null);
    expect(hoursResult(hours({ 9: 6, 20: 6 }))).toBe(null);
    expect(hoursResult(hours({ 9: 6, 20: 5 }))).toBe(null);
    expect(hoursResult(hours(Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h, 1]))))).toBe(null);
    expect(hoursResult(hours({}))).toBe(null);
  });
});

describe('categoryResult', () => {
  const row = (category, planned_minutes, actual_minutes, items = 5) => ({ category, items, planned_minutes, actual_minutes });

  it('what took longer than planned, the biggest first', () => {
    expect(categoryResult([row('Work', 300, 340), row('Study', 200, 290)])).toBe('Study took 1 h 30 min more than planned');
  });

  it('a small difference is not a result', () => {
    expect(categoryResult([row('Work', 300, 320), row('Study', 200, 200)])).toBe('Most of your planned time was for Work');
    expect(categoryResult([row('Work', 1000, 1040), row('Study', 900, 0), row('Home', 900, 0)])).toBe(null); // 40 min of 1,000
  });

  it('no category, few items, half, or only one: the plain title', () => {
    expect(categoryResult([row('Uncategorised', 300, 600), row('Study', 100, 0)])).toBe(null);
    expect(categoryResult([row('Work', 60, 200, 1), row('Study', 60, 0)])).toBe(null);
    expect(categoryResult([row('Work', 100, 0), row('Study', 100, 0)])).toBe(null); // half is not "most"
    expect(categoryResult([row('Work', 100, 0)])).toBe(null);
    expect(categoryResult([])).toBe(null);
  });
});

describe('the focus sentences', () => {
  const days = (...sessions) => sessions.map((n) => ({ sessions: n, minutes: n * 25 }));
  const weeks = (...minutes) => minutes.map((m) => ({ minutes: m }));
  const cat = (category, minutes, sessions = 2) => ({ category, minutes, sessions });

  it('days', () => {
    expect(focusDayResult(days(1, 0, 2, 0, 1))).toBe('You focused on 3 of 5 days');
    expect(focusDayResult(days(1, 1, 1))).toBe('You focused on all 3 days');
    expect(focusDayResult(days(1, 0, 2, 0, 0))).toBe(null);
  });

  it('weeks: only "more", because this week is not over', () => {
    expect(focusWeekResult(weeks(10, 50, 60))).toBe('You focused more this week than last week');
    expect(focusWeekResult(weeks(10, 60, 50))).toBe(null);
    expect(focusWeekResult(weeks(50, 50))).toBe(null);
    expect(focusWeekResult(weeks(0, 50))).toBe(null);
    expect(focusWeekResult(weeks(50))).toBe(null);
    expect(focusWeekResult([])).toBe(null);
  });

  it('categories: "most" is more than half', () => {
    expect(focusCategoryResult([cat('Study', 60), cat('Work', 50)])).toBe('Most of your focus time went to Study');
    expect(focusCategoryResult([cat('Study', 60, 3)])).toBe('All your focus time went to Study');
    expect(focusCategoryResult([cat('Study', 40), cat('Work', 30), cat('Home', 30)])).toBe(null);
    expect(focusCategoryResult([cat('Uncategorised', 90), cat('Work', 50)])).toBe(null);
    expect(focusCategoryResult([cat('Study', 60, 1), cat('Work', 5, 1)])).toBe(null);
  });
});

describe('minuteStep', () => {
  it('round steps, five lines at most', () => {
    expect([0, 25, 26, 75, 150, 300, 301, 600, 1500, 3000, 6000].map(minuteStep)).toEqual([5, 5, 15, 15, 30, 60, 120, 120, 300, 600, 1200]);
    expect(minuteStep(20000)).toBe(4200);
  });
});
