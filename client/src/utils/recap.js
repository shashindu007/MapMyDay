// MapMyDay · client/src/utils/recap.js
// The weekly recap: which week it is about, its numbers, the best day and one useful sentence. Pure functions.
// UI-08 · docs/design/UI-08-week-and-recap.md

import { countWords, daysBetween, weekdayName, weekRange } from './dates';
import { countsOf } from './streak';

// A "row" is one day from GET /api/analytics/weekly.

const LAST_WEEK_UNTIL = 2; // Tuesday (0 is Sunday): before Wednesday, this week has too little to tell
const ENOUGH_DAYS = 3; // days with a plan, before the recap says anything about how the week went
const CLEAR_DIFFERENCE = 0.25; // a smaller difference between two kinds of days is only chance

export const showsLastWeek = (today) => daysBetween(weekRange(today).start, today) <= LAST_WEEK_UNTIL;

// 'Monday, Wednesday and Friday'
const joinWords = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

const shareDone = (days) => days.reduce((sum, day) => sum + day.done, 0) / days.reduce((sum, day) => sum + day.total, 0);

// "Were the shorter plans the better ones?" The largest plan that still counts as short, or null
// if there is no clear answer. Today is left out: it is not over, so its plan would look unfinished.
const shortPlanLimit = (planned, today) => {
  const over = planned.filter((day) => day.date !== today);
  const average = over.reduce((sum, day) => sum + day.total, 0) / over.length;
  const short = over.filter((day) => day.total <= average);
  const long = over.filter((day) => day.total > average);
  if (short.length < 2 || long.length < 2) return null; // one day proves nothing
  if (shareDone(short) - shareDone(long) < CLEAR_DIFFERENCE) return null;
  return Math.max(...short.map((day) => day.total));
};

// One sentence, the most useful one first. It says what worked, and never what did not.
const sentenceOf = (days, today) => {
  const planned = days.filter((day) => day.total > 0);
  if (planned.length < ENOUGH_DAYS) return null;

  const limit = shortPlanLimit(planned, today);
  if (limit !== null) return `Shorter plans worked well: you finished more of your plan on days with up to ${countWords(limit, 'thing')}.`;

  const full = planned.filter((day) => day.done === day.total);
  if (full.length === planned.length) return 'You finished everything on every day with a plan.';
  if (full.length > 1) return `You finished everything on ${full.length} days: ${joinWords(full.map((day) => weekdayName(day.date)))}.`;

  const active = planned.filter((day) => day.done > 0);
  return active.length > 1 ? `You finished something on ${active.length} days.` : null;
};

// The recap of one week, up to today:
//   { from, to, spent, focus, sessions, best: { date, done } or null, sentence or null }
// best: the day with the most things done; then the most time spent; then the earlier one.
// null when there is nothing to tell: no time, no focus and nothing done.
export const recapOf = (rows, today) => {
  const days = rows.filter((row) => row.date <= today).map((row) => ({ ...row, ...countsOf(row) }));
  if (days.length === 0) return null;

  const sum = (field) => days.reduce((total, day) => total + day[field], 0);
  const [spent, focus, sessions] = [sum('spent_minutes'), sum('focus_minutes'), sum('focus_sessions')];
  const top = days.reduce((best, day) => (day.done > best.done || (day.done === best.done && day.spent_minutes > best.spent_minutes) ? day : best));
  if (spent === 0 && focus === 0 && top.done === 0) return null;

  return {
    from: days[0].date,
    to: days.at(-1).date,
    spent,
    focus,
    sessions,
    best: top.done > 0 ? { date: top.date, done: top.done } : null,
    sentence: sentenceOf(days, today),
  };
};

// The recap to show: last week until Tuesday, then this week so far. If last week has nothing to
// tell, this week does. { isLastWeek, recap }, where recap is null for a user who has just started.
export const pickRecap = (today, thisWeek, lastWeek) => {
  const last = showsLastWeek(today) && lastWeek ? recapOf(lastWeek, today) : null;
  if (last) return { isLastWeek: true, recap: last };
  return { isLastWeek: false, recap: recapOf(thisWeek, today) };
};

// The words under one day of the week. A plan with nothing done says what was planned, not "0 of 4".
export const dayWords = ({ date, total, done }, today) => {
  if (total === 0) return date > today ? 'Free' : 'Rest day';
  return done === 0 ? `${total} planned` : `${done} of ${total} done`;
};
