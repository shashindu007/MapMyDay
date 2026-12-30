// MapMyDay · client/src/utils/course.js
// The day as a course: checkpoints in time order, where "you are here" is, punch patterns. Pure functions.
// UI-05 · docs/design/UI-05-today-as-a-course.md

// No data rules live here. dayItems.js decides which bucket an item is in; this file only turns
// those buckets into something that can be drawn.

// bucket name (dayItems.js) -> how its checkpoint looks
const STATES = { completed: 'done', incomplete: 'missed', needsReview: 'review', current: 'now', upcoming: 'later', anytime: 'later' };

// { stops, anytime }: everything with a time, numbered in time order, and everything without one.
// freeAfter: the minutes with nothing planned between this stop and the next (0 if none).
export const buildCourse = (buckets) => {
  const all = Object.entries(buckets).flatMap(([name, items]) => items.map((item) => ({ item, state: STATES[name] })));
  const timed = all
    .filter(({ item }) => item.startMinutes !== null)
    .sort((a, b) => a.item.startMinutes - b.item.startMinutes || a.item.title.localeCompare(b.item.title));

  const stops = timed.map((stop, i) => {
    const next = timed[i + 1];
    const end = stop.item.endMinutes ?? stop.item.startMinutes;
    return { ...stop, number: i + 1, freeAfter: next ? Math.max(0, next.item.startMinutes - end) : 0 };
  });
  // Still open first, then the finished ones.
  const anytime = all
    .filter(({ item }) => item.startMinutes === null)
    .sort((a, b) => Number(a.state !== 'later') - Number(b.state !== 'later'));
  return { stops, anytime };
};

// Where is the user on the route? leg: the stop they last passed (-1: before the first one).
// part: how much of the way from that stop's start to the next stop's start has gone by, 0 to 1.
export const youAreHere = (stops, nowMinutes) => {
  const leg = stops.findLastIndex(({ item }) => item.startMinutes <= nowMinutes);
  if (leg === -1) return { leg: -1, part: 0 };
  const start = stops[leg].item.startMinutes;
  const end = stops[leg + 1]?.item.startMinutes ?? stops[leg].item.endMinutes ?? start;
  return { leg, part: end <= start ? 1 : Math.min(1, (nowMinutes - start) / (end - start)) };
};

// A small random number maker that always gives the same row for the same text (mulberry32).
// So every date has its own terrain, and the same date looks the same after a reload.
export const seededRandom = (text) => {
  let seed = 2166136261;
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Where each checkpoint sits across the route's column, in percent: left, right, left, right.
export const routeBends = (count, seed) => {
  const random = seededRandom(`${seed}-route`);
  return Array.from({ length: count }, (_, i) => Math.round((i % 2 === 0 ? 24 : 58) + random() * 18));
};

// One leg is this curve, in a box of 100 x 100: down from (from, 0) to (to, 100).
export const legPath = (from, to) => `M${from} 0C${from} 50 ${to} 50 ${to} 100`;

// The same curve lying on its side, for the focus screen: from (0, from) to (100, to).
export const legAcross = (from, to) => `M0 ${from}C50 ${from} 50 ${to} 100 ${to}`;

// The x on that curve at height part (0 to 1), or for legAcross the height at x. The curve gives x and y for a step t, so find the t
// whose y is the wanted height by halving the range again and again.
export const legX = (from, to, part) => {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const t = (low + high) / 2;
    if (1.5 * t * (1 - t) + t ** 3 < part) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  const share = 3 * (1 - t) * t ** 2 + t ** 3; // how much of the way across
  return from + (to - from) * share;
};

// The pins of a real control punch: every checkpoint leaves its own pattern in the card.
// 9 places, row by row. After the last pattern they start again.
const PATTERNS = ['101010101', '010111010', '111000111', '100111001', '001010100', '110110000', '101000101', '010101010', '100010111', '011100011', '111010010', '100100111'];
export const punchPattern = (number) => [...PATTERNS[(number - 1) % PATTERNS.length]].map((pin) => pin === '1');

// Never below 0: the page's clock ticks every 30 seconds, so it can be a moment behind.
export const minutesUntil = (item, nowMinutes) => Math.max(0, item.startMinutes - nowMinutes);
export const minutesLeft = (item, nowMinutes) => Math.max(0, item.endMinutes - nowMinutes);
