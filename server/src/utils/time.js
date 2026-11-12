// MapMyDay · server/src/utils/time.js
// toMinutes('09:30') and padTime('9:5') -> '09:05'.
// Step 3.1 · Week 3 · docs/FILE-STRUCTURE.md

// Times are text like '09:30'. For maths ("is this before that?", "how long is this slot?")
// we turn a time into minutes since midnight, and back.

// toMinutes('09:30') -> 570. Returns null for anything that is not a time.
const toMinutes = (time) => {
  if (typeof time !== 'string') return null;
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
};

// minutesToTime(570) -> '09:30'. The opposite of toMinutes.
const minutesToTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

// padTime('9:5') -> '09:05'. People type times without the zeros; the database wants two digits,
// because only two-digit times sort correctly as text ('9:00' would sort after '10:00').
// Returns null for anything that is not a real time, so the caller can refuse it.
const padTime = (time) => {
  const minutes = toMinutes(time);
  return minutes === null ? null : minutesToTime(minutes);
};

module.exports = { toMinutes, minutesToTime, padTime };
