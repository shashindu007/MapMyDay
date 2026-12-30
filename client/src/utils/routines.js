// MapMyDay · client/src/utils/routines.js
// How a routine is shown: its colour, its days in words, and the round route of its steps. Pure functions.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { DAY_NAMES, RECURRENCE_LABELS } from '../api/routines';
import { seededRandom } from './course';

// The six chart colours of the theme, in their order (docs/design/THEME.md). A routine stores the day
// value; at night the lighter one is shown. The first is also the server's DEFAULT_COLOR.
export const ROUTINE_COLORS = [
  { name: 'Magenta', value: '#A3157F' },
  { name: 'Gold', value: '#C98500' },
  { name: 'Blue', value: '#0B78A6' },
  { name: 'Orange', value: '#D9541E' },
  { name: 'Violet', value: '#6D5FC7' },
  { name: 'Green', value: '#2F8A50' },
];

const placeOf = (color) => ROUTINE_COLORS.findIndex(({ value }) => value === color.toUpperCase());

// Is it one of the six? Older routines may have any other colour, and keep it.
export const isThemeColor = (color) => placeOf(color) !== -1;

// The colour to draw with.
export const colorFor = (color) => (isThemeColor(color) ? `var(--chart-${placeOf(color) + 1})` : color);

// Seven times yes or no, Sunday first: the days this routine runs on.
export const runDays = ({ type, days_of_week }) =>
  DAY_NAMES.map((_, day) => {
    if (type === 'daily') return true;
    const isWeekend = day === 0 || day === 6;
    if (type === 'weekdays') return !isWeekend;
    if (type === 'weekends') return isWeekend;
    return days_of_week.includes(day);
  });

// 'Every day', or 'Mon, Fri'
export const recurrenceWords = (recurrence) =>
  recurrence.type === 'custom' ? recurrence.days_of_week.map((day) => DAY_NAMES[day]).join(', ') : RECURRENCE_LABELS[recurrence.type];

// The loop of a routine, in a box of 120 x 120: { path, marks: [{ x, y }] }. Not a perfect circle but a
// track through a landscape, always the same for the same seed. The marks start at the top and go round.
export const loopShape = (count, seed) => {
  const random = seededRandom(seed);
  const [turnA, turnB] = [random() * 2 * Math.PI, random() * 2 * Math.PI];
  // part: how far around, 0 to 1
  const point = (part) => {
    const angle = (part - 0.25) * 2 * Math.PI;
    const radius = 43 + 3.5 * Math.sin(2 * angle + turnA) + 2 * Math.sin(3 * angle + turnB);
    const round = (n) => Math.round(n * 10) / 10;
    return { x: round(60 + radius * Math.cos(angle)), y: round(60 + radius * Math.sin(angle)) };
  };
  const path = Array.from({ length: 60 }, (_, i) => point(i / 60)).map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`);
  return { path: `${path.join('')}Z`, marks: Array.from({ length: count }, (_, i) => point(i / count)) };
};
