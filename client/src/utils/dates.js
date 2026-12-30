// MapMyDay · client/src/utils/dates.js
// toYmd(date) in local time, and other date helpers for the browser.
// Steps 3.1, 5.8, UI-16 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

import { dateFormat } from './intl';

// A small start, written in Step 2.8 because the Tasks page needs it. Step 3.1 adds the rest.
// A "day" here is text like '2026-11-11', the same form the server stores.

const two = (n) => String(n).padStart(2, '0');

// The computer's own date as 'YYYY-MM-DD'. Not toISOString(): that gives the UTC date, which is
// the wrong day in Sri Lanka from midnight until 05:30.
export const toYmd = (date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

// The clock on the wall in a timezone, as 'YYYY-MM-DDTHH:MM'.
// Two of these can be compared as plain text: the later moment is the "bigger" text.
export const wallTime = (timeZone, date = new Date()) => {
  try {
    const parts = dateFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type).value;
    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
  } catch {
    // A timezone this browser does not know: use the computer's own time.
    return `${toYmd(date)}T${two(date.getHours())}:${two(date.getMinutes())}`;
  }
};

// Today's date as the user sees it, the same answer the server gives for this user.
export const todayIn = (timeZone) => wallTime(timeZone).slice(0, 10);

// addDays('2026-02-28', 1) -> '2026-03-01'. days can be negative.
// The sum is done in UTC, where every day has 24 hours, so a clock change can never skip a day.
export const addDays = (day, days) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// How many days from one day to another. daysBetween('2026-11-09', '2026-11-11') -> 2
export const daysBetween = (from, to) =>
  Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / (24 * 60 * 60 * 1000));

// 'Today', 'Yesterday', '3 days ago', 'Tomorrow', 'In 3 days'
export const dayLabel = (day, today) => {
  const diff = daysBetween(day, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff === -1) return 'Tomorrow';
  return diff > 0 ? `${diff} days ago` : `In ${-diff} days`;
};

// The week that holds this day, Sunday to Saturday: { start, end }.
export const weekRange = (day) => {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 is Sunday
  const start = addDays(day, -weekday);
  return { start, end: addDays(start, 6) };
};

// The first and last day of a month. monthRange('2028-02') -> { start: '2028-02-01', end: '2028-02-29' }.
export const monthRange = (month) => {
  const [year, m] = month.split('-').map(Number);
  // "Day 0 of the next month" is JavaScript for "the last day of this month". Leap years included.
  const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, '0')}` };
};

// 'Wednesday, 11 November', in the language of the browser.
const DAY_WORDS = { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' };
export const formatDay = (day) => dateFormat(undefined, DAY_WORDS).format(new Date(`${day}T00:00:00Z`));

// Step 5.8: formatDay cut around the day's number: { before: 'Wednesday, ', number: '11', after: ' November' }.
// A calendar shows only the number; the words before and after are added for screen readers,
// so what is read out ("Wednesday, 11 November") CONTAINS what is seen ("11"), as WCAG 2.5.3 asks.
// formatToParts keeps each language's own order: in US English it is 'Wednesday, November ' + '11'.
export const dayParts = (day) => {
  const parts = dateFormat(undefined, DAY_WORDS).formatToParts(new Date(`${day}T00:00:00Z`));
  const at = parts.findIndex((p) => p.type === 'day');
  const join = (list) => list.map((p) => p.value).join('');
  return { before: join(parts.slice(0, at)), number: parts[at].value, after: join(parts.slice(at + 1)) };
};

// '2026-11-11' -> 'Wednesday', or 'Wed' with 'short'. In the language of the browser.
export const weekdayName = (day, length = 'long') =>
  dateFormat(undefined, { weekday: length, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

// '2026-11' -> 'November 2026'
export const formatMonth = (month) =>
  dateFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));

// '2026-11-16' -> '16 Nov'. Short, for chart labels.
export const shortDay = (day) =>
  dateFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

// (1, 'session') -> '1 session', (3, 'session') -> '3 sessions'.
export const countWords = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

// 95 -> '1 h 35 min'. A length of time, for numbers on the analytics pages.
export const formatMinutes = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
};

// Step 5.4 (moved here from Dashboard.jsx, so the Dashboard and the Wallet share it):
// every day of a month grid, Sunday to Saturday, from the Sunday before day 1 to the Saturday
// after the last day. Always whole weeks: 28, 35 or 42 days.
export const monthGrid = (month) => {
  const { start, end } = monthRange(month);
  const lead = new Date(`${start}T00:00:00Z`).getUTCDay(); // 0 when the month starts on a Sunday
  const days = [];
  for (let d = addDays(start, -lead); days.length < 42; d = addDays(d, 1)) {
    days.push(d);
    if (d >= end && days.length % 7 === 0) break;
  }
  return days;
};

// Step 5.8: where a key moves the focus in a month calendar, like a paper calendar.
// Left and Right: a day back or on. Up and Down: a week. Home and End: the first or last day.
// Never past the month (start and end are its first and last day).
// Returns null for any other key, so the caller knows it is not a calendar key.
const DAY_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
export const stepDay = (day, key, start, end) => {
  if (key === 'Home') return start;
  if (key === 'End') return end;
  if (!(key in DAY_STEPS)) return null;
  const next = addDays(day, DAY_STEPS[key]);
  if (next < start) return start;
  if (next > end) return end;
  return next;
};

// ---------- Timezones (Step 5.5) ----------

// The timezone this device is set to, such as 'Asia/Colombo'. undefined if the browser cannot say.
// (Moved here from AuthContext.jsx: register and the Settings page both use it.)
export const deviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

// Every timezone the browser knows ('Africa/Abidjan' ... 'Pacific/Wallis'), plus UTC, A to Z.
// The server checks a timezone the same way (with Intl), so any name in this list is accepted.
export const timezoneList = () => {
  let zones = [];
  try {
    zones = Intl.supportedValuesOf('timeZone');
  } catch {
    // An older browser: the list then holds only the device's zone and UTC.
  }
  return [...new Set([...zones, 'UTC', deviceTimezone()].filter(Boolean))].sort();
};
