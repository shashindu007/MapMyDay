// MapMyDay · client/src/utils/course.test.js
// Tests for the day drawn as a course (course.js) and its contour lines (contours.js).
// UI-05 · docs/design/UI-05-today-as-a-course.md

import { describe, expect, it } from 'vitest';
import { contourLines, contourMap } from './contours';
import { buildCourse, legX, punchPattern, routeBends, seededRandom, youAreHere } from './course';
import { countWords } from './dates';
import { bucketDayItems } from './dayItems';

const item = (title, start, end, status = 'pending') => ({
  key: title,
  title,
  status,
  startMinutes: start,
  endMinutes: end,
});

describe('buildCourse', () => {
  const NOW = 11 * 60;
  const items = [
    item('Later', 12 * 60, 13 * 60),
    item('Done', 7 * 60, 8 * 60, 'completed'),
    item('Now', 10 * 60 + 30, 11 * 60 + 30),
    item('Unanswered', 9 * 60, 10 * 60),
    item('Missed', 8 * 60, 9 * 60, 'missed'),
    item('No time', null, null),
    item('No time, done', null, null, 'completed'),
  ];
  const { stops, anytime } = buildCourse(bucketDayItems(items, NOW));

  it('puts every item with a time in time order, numbered from 1', () => {
    expect(stops.map((s) => [s.number, s.item.title])).toEqual([[1, 'Done'], [2, 'Missed'], [3, 'Unanswered'], [4, 'Now'], [5, 'Later']]);
  });

  it('gives each its look', () => {
    expect(stops.map((s) => s.state)).toEqual(['done', 'missed', 'review', 'now', 'later']);
  });

  it('keeps items without a time apart, open ones first, and loses none', () => {
    expect(anytime.map((s) => [s.item.title, s.state])).toEqual([['No time', 'later'], ['No time, done', 'done']]);
    expect(stops.length + anytime.length).toBe(items.length);
  });

  it('counts the free minutes to the next stop, never below 0', () => {
    expect(stops.map((s) => s.freeAfter)).toEqual([0, 0, 30, 30, 0]);
    const overlap = buildCourse(bucketDayItems([item('A', 60, 180), item('B', 120, 200)], 0));
    expect(overlap.stops[0].freeAfter).toBe(0);
  });

  it('is empty for an empty day', () => {
    expect(buildCourse(bucketDayItems([], NOW))).toEqual({ stops: [], anytime: [] });
  });
});

describe('youAreHere', () => {
  const { stops } = buildCourse(bucketDayItems([item('A', 600, 660), item('B', 720, 780)], 0));

  it('is before the first stop, then on a leg, then at the end', () => {
    expect(youAreHere(stops, 500)).toEqual({ leg: -1, part: 0 });
    expect(youAreHere(stops, 600)).toEqual({ leg: 0, part: 0 });
    expect(youAreHere(stops, 660)).toEqual({ leg: 0, part: 0.5 });
    expect(youAreHere(stops, 750)).toEqual({ leg: 1, part: 0.5 });
    expect(youAreHere(stops, 1400)).toEqual({ leg: 1, part: 1 });
  });

  it('works for no stops, and for a stop with no end', () => {
    expect(youAreHere([], 600)).toEqual({ leg: -1, part: 0 });
    expect(youAreHere(buildCourse(bucketDayItems([item('A', 600, null)], 0)).stops, 700)).toEqual({ leg: 0, part: 1 });
  });
});

describe('the route', () => {
  it('follows the curve from one stop to the next', () => {
    expect(legX(20, 80, 0)).toBeCloseTo(20, 1);
    expect(legX(20, 80, 0.5)).toBeCloseTo(50, 1);
    expect(legX(20, 80, 1)).toBeCloseTo(80, 1);
  });

  it('is the same for the same day, and stays inside its column', () => {
    expect(routeBends(8, '2026-12-25')).toEqual(routeBends(8, '2026-12-25'));
    expect(routeBends(8, '2026-12-25')).not.toEqual(routeBends(8, '2026-12-26'));
    for (const x of routeBends(50, 'any')) expect(x >= 20 && x <= 80).toBe(true);
  });
});

describe('seededRandom', () => {
  it('repeats for the same text and gives numbers from 0 to 1', () => {
    const a = seededRandom('x');
    const b = seededRandom('x');
    for (let i = 0; i < 100; i++) {
      const n = a();
      expect(n).toBe(b());
      expect(n >= 0 && n < 1).toBe(true);
    }
  });
});

describe('punchPattern', () => {
  it('has 9 places, and 12 patterns that all differ', () => {
    const all = Array.from({ length: 12 }, (_, i) => punchPattern(i + 1));
    for (const pattern of all) expect(pattern).toHaveLength(9);
    expect(new Set(all.map(String)).size).toBe(12);
    expect(punchPattern(13)).toEqual(punchPattern(1));
  });
});

describe('contours', () => {
  it('draws one closed ring around one hill, at the right distance', () => {
    const hill = (x, y) => 10 - Math.hypot(x - 10, y - 10);
    const lines = contourLines(hill, 20, 20, 5); // the height is 5 at 5 steps from the top
    expect(lines).toHaveLength(1);
    expect(lines[0][0]).toEqual(lines[0].at(-1));
    for (const [x, y] of lines[0]) expect(Math.hypot(x - 10, y - 10)).toBeCloseTo(5, 0);
  });

  it('is the same map for the same day and another map for another day', () => {
    expect(contourMap('2026-12-25')).toEqual(contourMap('2026-12-25'));
    expect(contourMap('2026-12-25')).not.toEqual(contourMap('2026-12-26'));
    expect(JSON.stringify(contourMap('2026-12-25'))).not.toContain('NaN');
  });

  it('skips the empty squares without losing a line (UI-16)', () => {
    // Two hills and flat ground between them: most squares have no line in them.
    const hills = (x, y) => Math.exp(-((x - 5) ** 2 + (y - 5) ** 2) / 8) + Math.exp(-((x - 11) ** 2 + (y - 11) ** 2) / 8);
    const lines = contourLines(hills, 16, 16, 0.5);
    expect(lines).toHaveLength(2); // one ring round each hill
    for (const line of lines) expect(line[0]).toEqual(line.at(-1)); // both are closed
  });
});

describe('countWords', () => {
  it('writes one without an s', () => {
    expect([0, 1, 2].map((n) => countWords(n, 'session'))).toEqual(['0 sessions', '1 session', '2 sessions']);
  });
});
