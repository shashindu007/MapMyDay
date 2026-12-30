// MapMyDay · client/src/utils/streak.js
// The streak ("12 days on course"), its words, and which days get a stamp. Pure functions.
// UI-12 · docs/design/UI-12-streaks-and-stamps.md

import { addDays, countWords, daysBetween } from './dates';

// A "row" is one day from GET /api/analytics/trends, oldest first and without gaps. The routine_ fields
// are the routine steps without a time: Today shows them, so they count here too.

const FORGIVEN_DAYS = 7; // one missed day in this many is forgiven
export const STAMP_DAYS = 12 * 7;

// Everything on that day's page: { total, done }.
export const countsOf = (row) => ({
  total: row.total + (row.routine_total ?? 0),
  done: row.completed + (row.routine_completed ?? 0),
});

// 'done' (at least one thing), 'rest' (nothing planned) or 'missed' (planned, but nothing done).
export const dayKind = (row) => {
  const { total, done } = countsOf(row);
  if (done > 0 || row.focus_sessions > 0) return 'done';
  return total === 0 ? 'rest' : 'missed';
};

// The server's rows with today as the page shows it now, so Complete and Undo change the streak at once.
// live: { date, total, completed }, where routine steps are already counted.
export const withToday = (rows, live) => {
  const saved = rows.find((row) => row.date === live.date);
  return [...rows.filter((row) => row.date < live.date), { ...live, focus_sessions: saved?.focus_sessions ?? 0 }];
};

// { current, best, atLeast, today }
//   current   days on course now
//   best      the longest one in these rows, the current one included
//   atLeast   the streak began on the first row, so it may be longer than the data: "365+"
//   today     dayKind of today
export const streakOf = (rows, today) => {
  let current = 0;
  let best = 0;
  let lastMiss = null; // the last forgiven day of this streak
  let start = null;

  for (const row of rows) {
    const kind = dayKind(row);
    if (kind === 'done') {
      if (current === 0) start = row.date;
      current += 1;
      best = Math.max(best, current);
    } else if (kind === 'missed' && row.date !== today && current > 0) {
      // Today is never a missed day: it is not over yet.
      if (lastMiss !== null && daysBetween(lastMiss, row.date) < FORGIVEN_DAYS) {
        current = 0;
        lastMiss = null;
      } else {
        lastMiss = row.date;
      }
    }
  }

  const todayRow = rows.find((row) => row.date === today);
  return { current, best, atLeast: current > 0 && start === rows[0].date, today: todayRow ? dayKind(todayRow) : 'rest' };
};

// What the page says: { title, note }. It shows what is there and what comes next, and never what was lost.
export const streakWords = ({ current, best, atLeast, today }) => {
  if (current === 0 && best === 0) {
    return { title: 'Your course starts here', note: 'Finish one thing today, and it is day 1.' };
  }
  if (current === 0) {
    return { title: 'A new course starts here', note: `Finish one thing today, and it is day 1. Your best so far: ${countWords(best, 'day')}.` };
  }

  const title = atLeast ? `${current}+ days on course` : `${countWords(current, 'day')} on course`;
  if (today === 'rest') return { title, note: 'Nothing is planned today. A rest day is fine: the count stays.' };
  if (today === 'missed') return { title, note: 'Today counts as soon as you finish one thing.' };
  if (best > current) return { title, note: `Today counts. Your best so far: ${countWords(best, 'day')}.` };
  return { title, note: current === 1 ? 'Today counts. A good start.' : 'Today counts. This is your best so far.' };
};

// The days of the last 12 weeks with everything done, the newest first: [{ date, total }].
export const stampsOf = (rows, today) => {
  const from = addDays(today, -(STAMP_DAYS - 1));
  return rows
    .filter((row) => row.date >= from && row.date <= today)
    .map((row) => ({ date: row.date, ...countsOf(row) }))
    .filter(({ total, done }) => total > 0 && done === total)
    .map(({ date, total }) => ({ date, total }))
    .reverse();
};
