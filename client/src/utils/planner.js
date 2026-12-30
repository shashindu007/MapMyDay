// MapMyDay · client/src/utils/planner.js
// The day while it is being planned: which rows cannot be saved, the free time, and where a new row starts. Pure functions.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { formatMinutes } from './dates';
import { minutesToTime, toMin } from './dayItems';

// rows: the slots as they are in the boxes right now, so a time can be '' and a title can be empty.
// steps: what the user's routines will put into this day later: { key, title, slot_start_time, slot_end_time }.

const hasTimes = (row) => Boolean(row.slot_start_time && row.slot_end_time && row.slot_start_time < row.slot_end_time);
// Touching is fine: 09:00-10:00 and 10:00-11:00. The same rule as on the server (scheduleService.js).
const overlaps = (a, b) => a.slot_start_time < b.slot_end_time && b.slot_start_time < a.slot_end_time;
const nameOf = (row, i) => (row.title.trim() ? `“${row.title.trim()}”` : `slot ${i + 1}`);
const listWords = (names) => (names.length < 3 ? names.join(' and ') : `${names[0]} and ${names.length - 1} others`);

// One answer for each row, in the same order: { problem, isClash, note }.
//   problem  why this row cannot be saved, or ''
//   isClash  the problem is another row at the same time
//   note     only good to know: a routine step is at this time. The slot wins, and the step then
//            stands on Today without a slot, so this is no reason to stop.
export const checkRows = (rows, steps = []) =>
  rows.map((row, i) => {
    const answer = { problem: '', isClash: false, note: '' };
    if (!row.slot_start_time || !row.slot_end_time) return { ...answer, problem: 'Choose a start and an end time' };
    if (!hasTimes(row)) return { ...answer, problem: 'The end must be after the start' };
    const others = rows.flatMap((other, j) => (j !== i && hasTimes(other) && overlaps(row, other) ? [nameOf(other, j)] : []));
    if (others.length > 0) return { ...answer, problem: `Same time as ${listWords(others)}`, isClash: true };
    const names = steps.filter((step) => overlaps(row, step)).map(nameOf);
    return { ...answer, note: names.length > 0 ? `Your routine has ${listWords(names)} at this time` : '' };
  });

// The day as a route: { stops, planned, free }. planned and free are minutes between the first start
// and the last end. Two slots at the same time fill that time once.
// Each stop: { key, title, start, end, isStep, isClash, lane, freeAfter }.
//   lane       1: it starts before an earlier one has ended, so it is drawn beside it
//   freeAfter  minutes with nothing planned before the next stop
export const planRoute = (rows, steps = []) => {
  const checks = checkRows(rows, steps);
  const stops = [
    ...rows.map((row, i) => ({ row, title: row.title.trim() || `Slot ${i + 1}`, isStep: false, isClash: checks[i].isClash })),
    ...steps.map((row) => ({ row, title: row.title, isStep: true, isClash: false })),
  ]
    .filter(({ row }) => hasTimes(row))
    .map(({ row, ...stop }) => ({ ...stop, key: row.key, start: toMin(row.slot_start_time), end: toMin(row.slot_end_time) }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  let busyUntil = 0;
  let free = 0;
  stops.forEach((stop, i) => {
    stop.lane = i > 0 && stop.start < busyUntil ? 1 : 0;
    busyUntil = Math.max(busyUntil, stop.end);
    stop.freeAfter = i + 1 < stops.length ? Math.max(0, stops[i + 1].start - busyUntil) : 0;
    free += stop.freeAfter;
  });
  const span = stops.length > 0 ? busyUntil - stops[0].start : 0;
  return { stops, planned: span - free, free };
};

// '4 h planned, 1 h free'. Free means between the first and the last stop.
export const planWords = ({ planned, free }) =>
  `${formatMinutes(planned)} planned${free > 0 ? `, ${formatMinutes(free)} free` : ''}`;

const LAST_MINUTE = 23 * 60 + 59;
const SHORTEST = 30; // a new row needs at least this many minutes
const MORNING = 6 * 60;

// Where should a new row start? Where the last one ends, one hour long. On an empty day: today at the
// next half hour, any other day at 09:00. nowMinutes: only for today, otherwise null.
// Is the day full until midnight? Then in the first free half hour, today not before now.
export const nextSlotTimes = (rows, nowMinutes = null) => {
  const times = (start, latest = LAST_MINUTE) => ({ start: minutesToTime(start), end: minutesToTime(Math.min(start + 60, latest)) });
  const nextHalfHour = nowMinutes === null ? null : Math.ceil(nowMinutes / 30) * 30;
  const { stops } = planRoute(rows);
  if (stops.length === 0) return times(nextHalfHour === null ? 9 * 60 : Math.min(nextHalfHour, 23 * 60));

  const lastEnd = Math.max(...stops.map((stop) => stop.end));
  if (lastEnd + SHORTEST <= LAST_MINUTE) return times(lastEnd);

  let from = nextHalfHour ?? MORNING;
  for (const stop of stops) {
    if (stop.start - from >= SHORTEST) return times(from, stop.start);
    from = Math.max(from, stop.end);
  }
  return times(23 * 60); // no room at all: the row is marked, and the user decides
};
