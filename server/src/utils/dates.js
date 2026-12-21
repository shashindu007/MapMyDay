// MapMyDay · server/src/utils/dates.js
// userToday(timeZone), isRealDate, isRealMonth, addDays, daysBetween, weekRange, monthRange.
// Step 3.1 · Week 3 · docs/FILE-STRUCTURE.md

// A small start, written in Step 2.7 because /tasks/today needs it. Step 3.1 adds monthRange and the tests.
// Dates here are text like '2026-11-11': the user's own calendar day, with no time and no timezone.

// Today's date as the user sees it. The server may run in another country, so it must ask for the user's timezone.
// 'en-CA' is used only because Canada writes dates as YYYY-MM-DD.
const userToday = (timeZone) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// BUG-001: the years a user may send. A day planner has no use for 1850 or 9999, and a far year
// once froze the whole server (see docs/bugs/BUG-001-server-freeze.md). One rule, used everywhere.
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
// For the error messages, so a user who typed 2150 learns why it was refused.
const YEARS_TEXT = `between ${MIN_YEAR} and ${MAX_YEAR}`;
const inYears = (s) => {
  const year = Number(s.slice(0, 4));
  return year >= MIN_YEAR && year <= MAX_YEAR;
};

// true for a calendar day that exists, any 4-digit year. For checks INSIDE the server, where a
// sum may step just past MAX_YEAR (the week of 2100-12-31 ends in 2101). Users get isRealDate.
const isCalendarDay = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  // JavaScript turns 31 February into 3 March. If the text changed on the way back, the date was not real.
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// true only for a date that really exists, from MIN_YEAR to MAX_YEAR. '2026-02-31' has the right
// shape but is not a real day; '9999-12-31' is real but not one we accept.
const isRealDate = (s) => isCalendarDay(s) && inYears(s);

// true for a month like '2026-11', from MIN_YEAR to MAX_YEAR.
const isRealMonth = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s) && inYears(s);

// addDays('2026-02-28', 1) -> '2026-03-01'. days can be negative.
// The sum is done in UTC, where every day has 24 hours, so a clock change can never skip or repeat a day.
const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  const result = d.toISOString().slice(0, 10);
  // Past year 9999 toISOString() writes '+010000-01-01', which no longer sorts as a date (BUG-001).
  // Fail loudly here instead of handing that text to a comparison or a loop.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) throw new RangeError(`addDays(${date}, ${days}) leaves the 4-digit years`);
  return result;
};

// The number of days from one date to another: daysBetween('2026-11-01', '2026-11-30') -> 29.
// Done with numbers, never by comparing the text.
const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

// The week that holds this date, Sunday to Saturday: { start, end }.
const weekRange = (date) => {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 is Sunday
  const start = addDays(date, -weekday);
  return { start, end: addDays(start, 6) };
};

// The first and last day of a month. monthRange('2028-02') -> { start: '2028-02-01', end: '2028-02-29' }.
const monthRange = (month) => {
  if (!isRealMonth(month)) {
    throw new Error(`monthRange needs 'YYYY-MM' from ${MIN_YEAR} to ${MAX_YEAR}, got: ${month}`);
  }
  const [year, m] = month.split('-').map(Number);
  // "Day 0 of the NEXT month" is how JavaScript says "the last day of this month".
  // Date.UTC handles leap years for us: February 2028 ends on 29.
  const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, '0')}` };
};

module.exports = {
  MIN_YEAR,
  MAX_YEAR,
  YEARS_TEXT,
  userToday,
  isCalendarDay,
  isRealDate,
  isRealMonth,
  addDays,
  daysBetween,
  weekRange,
  monthRange,
};
