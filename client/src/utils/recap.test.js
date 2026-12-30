// MapMyDay · client/src/utils/recap.test.js
// Tests for the weekly recap: which week, the numbers, the best day, the sentence and the words.
// UI-08 · docs/design/UI-08-week-and-recap.md

import { describe, expect, it } from 'vitest';
import { addDays, weekdayName } from './dates';
import { dayWords, pickRecap, recapOf, showsLastWeek } from './recap';

const SUNDAY = '2026-12-27';
const SATURDAY = '2027-01-02';

// week([3, 2], null, ...) from Sunday on: [planned, done, minutes spent, minutes focused], null for a free day.
const week = (days, start = SUNDAY) =>
  Array.from({ length: 7 }, (_, i) => {
    const [total, completed, spent = 0, focus = 0] = days[i] ?? [0, 0];
    return {
      date: addDays(start, i),
      total,
      completed,
      spent_minutes: spent,
      focus_minutes: focus,
      focus_sessions: focus > 0 ? 1 : 0,
      routine_total: 0,
      routine_completed: 0,
    };
  });
const name = (i) => weekdayName(addDays(SUNDAY, i));

describe('which week', () => {
  it('last week on Sunday, Monday and Tuesday, this week from Wednesday', () => {
    const shown = Array.from({ length: 7 }, (_, i) => showsLastWeek(addDays(SUNDAY, i)));
    expect(shown).toEqual([true, true, true, false, false, false, false]);
  });

  it('works when the week goes over New Year', () => {
    expect(showsLastWeek('2027-01-01')).toBe(false); // the Friday of the same week
    expect(showsLastWeek('2027-01-03')).toBe(true); // the next Sunday
  });

  it('shows this week when last week has nothing to tell', () => {
    const picked = pickRecap(SUNDAY, week([[1, 1, 30]]), week([], '2026-12-20'));
    expect(picked).toMatchObject({ isLastWeek: false, recap: { spent: 30 } });
  });

  it('shows last week when it has something, and also when this week has more', () => {
    const picked = pickRecap(SUNDAY, week([[5, 5, 300]]), week([[1, 1, 30]], '2026-12-20'));
    expect(picked).toMatchObject({ isLastWeek: true, recap: { spent: 30, from: '2026-12-20', to: '2026-12-26' } });
  });

  it('has no recap for a new account, and does not need last week', () => {
    expect(pickRecap(SUNDAY, week([]), week([], '2026-12-20'))).toEqual({ isLastWeek: false, recap: null });
    expect(pickRecap(SUNDAY, week([]), null)).toEqual({ isLastWeek: false, recap: null });
  });
});

describe('the numbers', () => {
  it('no plan: nothing to tell', () => {
    expect(recapOf(week([]), SATURDAY)).toBeNull();
  });

  it('a plan with nothing done: nothing to tell, and no word about it', () => {
    expect(recapOf(week([[3, 0], [2, 0], [4, 0], [1, 0]]), SATURDAY)).toBeNull();
  });

  it('one day', () => {
    const recap = recapOf(week([null, [2, 2, 90, 25]]), SATURDAY);
    expect(recap).toEqual({ from: SUNDAY, to: SATURDAY, spent: 90, focus: 25, sessions: 1, best: { date: addDays(SUNDAY, 1), done: 2 }, sentence: null });
  });

  it('seven days are added up', () => {
    const recap = recapOf(week(Array(7).fill([2, 1, 60, 30])), SATURDAY);
    expect(recap).toMatchObject({ spent: 420, focus: 210, sessions: 7 });
  });

  it('this week so far ends today: later days do not count', () => {
    const recap = recapOf(week([[1, 1, 30], [1, 1, 30], [1, 1, 30]]), addDays(SUNDAY, 1));
    expect(recap).toMatchObject({ spent: 60, to: addDays(SUNDAY, 1) });
  });

  it('counts routine steps without a time', () => {
    const rows = week([[1, 1]]);
    rows[1] = { ...rows[1], routine_total: 3, routine_completed: 3 };
    expect(recapOf(rows, SATURDAY).best).toEqual({ date: rows[1].date, done: 3 });
  });
});

describe('the best day', () => {
  it('most things done, not the largest plan', () => {
    expect(recapOf(week([[9, 2, 60], [4, 4, 60]]), SATURDAY).best).toEqual({ date: addDays(SUNDAY, 1), done: 4 });
  });

  it('the same number done: more time spent wins, then the earlier day', () => {
    expect(recapOf(week([[2, 2, 30], [2, 2, 90]]), SATURDAY).best.date).toBe(addDays(SUNDAY, 1));
    expect(recapOf(week([[2, 2, 30], [2, 2, 30]]), SATURDAY).best.date).toBe(SUNDAY);
  });

  it('none if time was recorded but nothing is done', () => {
    expect(recapOf(week([[2, 0, 25, 25]]), SATURDAY)).toMatchObject({ spent: 25, best: null });
  });
});

describe('the sentence', () => {
  const sentence = (days, today = SATURDAY) => recapOf(week(days), today).sentence;

  it('needs at least 3 days with a plan', () => {
    expect(sentence([[1, 1], [1, 1]])).toBeNull();
    expect(sentence([[1, 1], [1, 1], [1, 1]])).toBe('You finished everything on every day with a plan.');
  });

  it('says that shorter plans worked well, if the difference is clear', () => {
    expect(sentence([[2, 2], [3, 3], [8, 3], [9, 4]])).toMatch(/up to 3 things\.$/);
    expect(sentence([[2, 2], [3, 2], [8, 7], [9, 8]])).not.toMatch(/Shorter/); // hardly a difference
    expect(sentence([[2, 2], [3, 3], [9, 3]])).not.toMatch(/Shorter/); // only one long day
  });

  it('does not judge today by a plan that is not over', () => {
    expect(sentence([[2, 2], [2, 2], [8, 3], [9, 0]], addDays(SUNDAY, 3))).not.toMatch(/Shorter/);
  });

  it('names the days with everything done', () => {
    expect(sentence([[2, 2], [2, 1], null, [2, 2], [2, 2]])).toBe(`You finished everything on 3 days: ${name(0)}, ${name(3)} and ${name(4)}.`);
  });

  it('else says on how many days something was done, or nothing', () => {
    expect(sentence([[2, 1], [2, 1], [2, 0]])).toBe('You finished something on 2 days.');
    expect(sentence([[2, 1], [2, 0], [2, 0]])).toBeNull();
  });

  it('never blames: no sentence speaks of what was not done', () => {
    const numbers = [null, [1, 0], [1, 1], [3, 1], [3, 3], [8, 2], [8, 8]];
    for (let i = 0; i < 2000; i++) {
      const days = Array.from({ length: 7 }, (_, day) => numbers[(i * (day + 3) + Math.floor(i / 7 ** (day % 4))) % numbers.length]);
      const text = recapOf(week(days), SATURDAY)?.sentence ?? '';
      expect(text).not.toMatch(/\b(not|only|miss\w*|fail\w*|lost|lose|less|worse|worst|never)\b/i);
      expect(text).not.toMatch(/NaN|undefined|null|Infinity/);
    }
  });
});

describe('dayWords', () => {
  const words = (total, done, date = SUNDAY) => dayWords({ date, total, done }, SUNDAY);
  it('says what was done, else what was planned', () => {
    expect(words(4, 3)).toBe('3 of 4 done');
    expect(words(4, 0)).toBe('4 planned');
  });
  it('a day with nothing is a rest day, and a later one is free', () => {
    expect(words(0, 0)).toBe('Rest day');
    expect(words(0, 0, SATURDAY)).toBe('Free');
  });
});
