// MapMyDay · client/src/utils/routines.test.js
// Tests for how a routine is shown.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROUTINE_COLORS, colorFor, isThemeColor, loopShape, recurrenceWords, runDays } from './routines';

describe('colours', () => {
  it('are the six chart colours of tokens.css, in the same order', () => {
    const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    ROUTINE_COLORS.forEach(({ value }, i) => expect(css).toContain(`--chart-${i + 1}: ${value.toLowerCase()};`));
  });

  it('a theme colour follows day and night, any other colour stays as it is', () => {
    expect(colorFor('#a3157f')).toBe('var(--chart-1)');
    expect(colorFor('#3B82F6')).toBe('#3B82F6');
    expect(isThemeColor('#3B82F6')).toBe(false);
  });
});

describe('days', () => {
  const days = (type, days_of_week = []) => runDays({ type, days_of_week }).map(Number).join('');

  it('start on Sunday', () => {
    expect([days('daily'), days('weekdays'), days('weekends'), days('custom', [1, 5])]).toEqual(['1111111', '0111110', '1000001', '0100010']);
  });

  it('in words', () => {
    expect(recurrenceWords({ type: 'custom', days_of_week: [1, 5] })).toBe('Mon, Fri');
    expect(recurrenceWords({ type: 'daily', days_of_week: [] })).toBe('Every day');
  });
});

describe('loopShape', () => {
  it('puts the marks on the track, the first one at the top, inside the box', () => {
    const { path, marks } = loopShape(4, 'routine-1');
    expect(marks).toHaveLength(4);
    expect(path.startsWith(`M${marks[0].x} ${marks[0].y}L`)).toBe(true);
    expect(marks[0].x).toBe(60);
    for (const { x, y } of marks) expect(Math.min(x, y) >= 10 && Math.max(x, y) <= 110).toBe(true);
  });

  it('is the same after a reload, and different for another routine', () => {
    expect(loopShape(3, 'a')).toEqual(loopShape(3, 'a'));
    expect(loopShape(3, 'a').path).not.toBe(loopShape(3, 'b').path);
  });

  it('a routine without steps is still a track', () => {
    expect(loopShape(0, 'a')).toMatchObject({ marks: [], path: expect.stringContaining('Z') });
  });
});
