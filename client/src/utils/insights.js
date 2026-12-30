// MapMyDay · client/src/utils/insights.js
// What the charts on Insights may say: which days are drawn, and one honest sentence for each chart. Pure functions.
// UI-14 · docs/design/UI-14-insights.md

import { formatMinutes } from './dates';

// Every "...Result" function gives the sentence for the title of a chart, or null. null means: there is
// too little data, or no clear answer, so the chart keeps its plain title. A sentence says only what the
// numbers show, and it says what worked, not what did not (docs/design/THEME.md, kind words).

const NO_CATEGORY = 'Uncategorised'; // the server's name for "no category": not a useful answer
const ENOUGH_DAYS = 5; // days with a plan, before the title says how the plans went
const BETTER = 0.15; // a smaller difference between two halves of the time is only chance
const ENOUGH_FINISHED = 10; // finished things, before the title names the best hours
const CLEARLY_MORE = 1.25; // the best hours must have 25% more than the next best ones
const ENOUGH_FOCUS_DAYS = 3;
const ENOUGH_SESSIONS = 3;
const ENOUGH_ITEMS = 3;
const LONGER_BY = 30; // minutes: less than this is not worth a title

const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);

// ---------- Plans ----------

// The days the line shows. A free day has no plan, so it has no percent: it is a gap, not 0%.
// Today is not over, so it would look like a bad day all morning: it joins once everything is done.
export const drawnDays = (days, today) => days.filter((day) => day.total > 0 && (day.date !== today || day.completed === day.total));

// One value for every day of the line: the percent, or null for a gap.
export const linePoints = (days, today) => {
  const drawn = new Set(drawnDays(days, today));
  return days.map((day) => (drawn.has(day) ? day.completion_rate : null));
};

// A day between two gaps has no line to either side. Without its dot nobody would see it.
export const isAlone = (points, i) => points[i] !== null && (points[i - 1] ?? null) === null && (points[i + 1] ?? null) === null;

const shareDone = (days) => sum(days, 'completed') / sum(days, 'total');

export const completionResult = (days, today) => {
  const drawn = drawnDays(days, today);
  if (drawn.length < ENOUGH_DAYS) return null;
  const half = Math.floor(drawn.length / 2);
  if (shareDone(drawn.slice(-half)) - shareDone(drawn.slice(0, half)) >= BETTER) return 'You finish more of your plan than before';
  const percent = Math.round(shareDone(drawn) * 100);
  return percent >= 50 ? `You finished ${percent}% of your plan` : null;
};

const hourText = (hour) => `${String(hour).padStart(2, '0')}:00`;

// byHour: 24 rows { hour, completed }. The two hours next to each other with the most finished things,
// or one hour, if the other one has nothing.
export const hoursResult = (byHour) => {
  if (sum(byHour, 'completed') < ENOUGH_FINISHED) return null;
  const pairs = byHour.slice(0, -1).map((row, i) => ({ from: row.hour, first: row.completed, second: byHour[i + 1].completed }));
  const size = (pair) => pair.first + pair.second;
  // Everything at 9: the pairs 8-10 and 9-11 are equal. The one that starts with the busy hour is better.
  const best = pairs.reduce((top, pair) => (size(pair) > size(top) || (size(pair) === size(top) && pair.first > top.first) ? pair : top));
  const others = pairs.filter((pair) => Math.abs(pair.from - best.from) > 1); // pairs that share no hour with it
  if (size(best) < Math.max(...others.map(size)) * CLEARLY_MORE) return null;
  const from = best.first === 0 ? best.from + 1 : best.from;
  const to = best.second === 0 ? best.from + 1 : best.from + 2;
  return `You finish most between ${hourText(from)} and ${hourText(to)}`;
};

// categories: [{ category, items, planned_minutes, actual_minutes }]
export const categoryResult = (categories) => {
  const named = categories.filter((c) => c.category !== NO_CATEGORY && c.items >= ENOUGH_ITEMS);
  const extra = (c) => c.actual_minutes - c.planned_minutes;
  const longer = named.filter((c) => c.planned_minutes > 0 && extra(c) >= LONGER_BY && extra(c) * 10 >= c.planned_minutes);
  if (longer.length > 0) {
    const most = longer.reduce((top, c) => (extra(c) > extra(top) ? c : top));
    return `${most.category} took ${formatMinutes(extra(most))} more than planned`;
  }
  const top = named.find((c) => c.planned_minutes * 2 > sum(categories, 'planned_minutes'));
  return top && categories.length > 1 ? `Most of your planned time was for ${top.category}` : null;
};

// ---------- Focus ----------

export const focusDays = (daily) => daily.filter((day) => day.sessions > 0).length;
export const hasFocusHabit = (daily) => focusDays(daily) >= ENOUGH_FOCUS_DAYS;

export const focusDayResult = (daily) => {
  if (!hasFocusHabit(daily)) return null;
  const active = focusDays(daily);
  return active === daily.length ? `You focused on all ${active} days` : `You focused on ${active} of ${daily.length} days`;
};

// weekly: whole weeks, the last one is this week, which is not over. So only "more" can be said.
export const focusWeekResult = (weekly) => {
  const [before, now] = weekly.slice(-2);
  return now && before.minutes > 0 && now.minutes > before.minutes ? 'You focused more this week than last week' : null;
};

// categories: [{ category, sessions, minutes }]
export const focusCategoryResult = (categories) => {
  if (sum(categories, 'sessions') < ENOUGH_SESSIONS) return null;
  const top = categories.find((c) => c.category !== NO_CATEGORY && c.minutes * 2 > sum(categories, 'minutes'));
  if (!top) return null;
  return categories.length === 1 ? `All your focus time went to ${top.category}` : `Most of your focus time went to ${top.category}`;
};

// ---------- The axis of a chart with minutes ----------

// The step between two lines, so the labels are round ('30 min', '2 h') and there are never many of them.
const STEPS = [5, 15, 30, 60, 120, 300, 600, 1200];
export const minuteStep = (max) => STEPS.find((step) => max <= step * 5) ?? Math.ceil(max / 5 / 600) * 600;
