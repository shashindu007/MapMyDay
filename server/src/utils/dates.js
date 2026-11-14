// MapMyDay · server/src/utils/dates.js
// userToday(timeZone), isRealDate, addDays, monthRange.
// Step 3.1 · Week 3 · docs/FILE-STRUCTURE.md

// A small start, written in Step 2.7 because /tasks/today needs it. Step 3.1 adds monthRange and the tests.
// Dates here are text like '2026-11-11': the user's own calendar day, with no time and no timezone.

// Today's date as the user sees it. The server may run in another country, so it must ask for the user's timezone.
// 'en-CA' is used only because Canada writes dates as YYYY-MM-DD.
const userToday = (timeZone) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// true only for a date that really exists. '2026-02-31' has the right shape but is not a real day.
const isRealDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  // JavaScript turns 31 February into 3 March. If the text changed on the way back, the date was not real.
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// addDays('2026-02-28', 1) -> '2026-03-01'. days can be negative.
// The sum is done in UTC, where every day has 24 hours, so a clock change can never skip or repeat a day.
const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// The week that holds this date, Sunday to Saturday: { start, end }.
const weekRange = (date) => {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 is Sunday
  const start = addDays(date, -weekday);
  return { start, end: addDays(start, 6) };
};

// The first and last day of a month. monthRange('2028-02') -> { start: '2028-02-01', end: '2028-02-29' }.
const monthRange = (month) => {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error(`monthRange needs 'YYYY-MM', got: ${month}`);
  }
  const [year, m] = month.split('-').map(Number);
  // "Day 0 of the NEXT month" is how JavaScript says "the last day of this month".
  // Date.UTC handles leap years for us: February 2028 ends on 29.
  const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, '0')}` };
};

module.exports = { userToday, isRealDate, addDays, weekRange, monthRange };
