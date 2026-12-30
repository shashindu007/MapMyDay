// MapMyDay · client/src/utils/planner.test.js
// Tests for the rules of the day planner.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { describe, expect, it } from 'vitest';
import { checkRows, nextSlotTimes, planRoute, planWords } from './planner';

const row = (title, slot_start_time, slot_end_time) => ({ key: title || 'none', title, slot_start_time, slot_end_time });
const problems = (...rows) => checkRows(rows).map((check) => check.problem);

describe('checkRows', () => {
  it('names the other slot on both rows, while the user is still typing', () => {
    const checks = checkRows([row('Lunch', '12:00', '13:00'), row('', '12:30', '14:00'), row('Walk', '14:00', '15:00')]);
    expect(checks.map((check) => check.problem)).toEqual(['Same time as slot 2', 'Same time as “Lunch”', '']);
    expect(checks.map((check) => check.isClash)).toEqual([true, true, false]);
  });

  it('touching slots are fine, in any order of the rows', () => {
    expect(problems(row('B', '10:00', '11:00'), row('A', '09:00', '10:00'))).toEqual(['', '']);
  });

  it('finds a short slot inside a long one that is not its neighbour', () => {
    expect(problems(row('Long', '09:00', '17:00'), row('A', '10:00', '11:00'), row('B', '12:00', '13:00'))).toEqual([
      'Same time as “A” and “B”',
      'Same time as “Long”',
      'Same time as “Long”',
    ]);
  });

  it('many at the same time stay one short line', () => {
    expect(problems(row('X', '09:00', '17:00'), row('A', '10:00', '11:00'), row('B', '12:00', '13:00'), row('C', '14:00', '15:00'))[0]).toBe('Same time as “A” and 2 others');
  });

  it('an empty time or a wrong order is said, and does not clash with others', () => {
    expect(problems(row('A', '', '10:00'), row('B', '10:00', '10:00'), row('C', '09:00', '11:00'))).toEqual(['Choose a start and an end time', 'The end must be after the start', '']);
  });

  it('a routine step at the same time is only a note', () => {
    expect(checkRows([row('Run', '06:00', '07:00')], [row('Stretch', '06:30', '06:45')])).toEqual([{ problem: '', isClash: false, note: 'Your routine has “Stretch” at this time' }]);
  });
});

describe('planRoute', () => {
  it('sorts the stops and counts the free time between them', () => {
    const route = planRoute([row('B', '11:30', '12:00'), row('A', '09:00', '10:00')]);
    expect(route.stops.map(({ title, freeAfter }) => [title, freeAfter])).toEqual([['A', 90], ['B', 0]]);
    expect(planWords(route)).toBe('1 h 30 min planned, 1 h 30 min free');
  });

  it('time that is planned twice counts once, and is not free', () => {
    const route = planRoute([row('Long', '09:00', '12:00'), row('Short', '10:00', '10:30'), row('Late', '13:00', '14:00')]);
    expect(route).toMatchObject({ planned: 240, free: 60 });
    expect(route.stops.map(({ lane, freeAfter }) => [lane, freeAfter])).toEqual([[0, 0], [1, 60], [0, 0]]);
  });

  it('a routine step fills its time, and rows without good times are left out', () => {
    const route = planRoute([row('A', '09:00', '10:00'), row('B', '', ''), row('C', '12:00', '11:00')], [row('Step', '07:00', '08:00')]);
    expect(route.stops.map(({ title, isStep }) => [title, isStep])).toEqual([['Step', true], ['A', false]]);
    expect(route.free).toBe(60);
  });

  it('an empty day', () => {
    expect(planRoute([])).toEqual({ stops: [], planned: 0, free: 0 });
  });
});

describe('nextSlotTimes', () => {
  it('starts where the last slot ends, whatever the order of the rows', () => {
    expect(nextSlotTimes([row('B', '14:00', '15:30'), row('A', '09:00', '10:00')])).toEqual({ start: '15:30', end: '16:30' });
    expect(nextSlotTimes([row('A', '21:00', '23:15')])).toEqual({ start: '23:15', end: '23:59' });
  });

  it('on an empty day: 09:00, or today the next half hour', () => {
    expect(nextSlotTimes([])).toEqual({ start: '09:00', end: '10:00' });
    expect(nextSlotTimes([], 10 * 60 + 5)).toEqual({ start: '10:30', end: '11:30' });
    expect(nextSlotTimes([], 23 * 60 + 40)).toEqual({ start: '23:00', end: '23:59' });
  });

  it('when the day is full until midnight: the first free half hour, today not before now', () => {
    const rows = [row('Work', '08:00', '12:00'), row('Late', '12:45', '23:59')];
    expect(nextSlotTimes(rows)).toEqual({ start: '06:00', end: '07:00' });
    expect(nextSlotTimes(rows, 9 * 60)).toEqual({ start: '12:00', end: '12:45' });
  });

  it('never gives a row that ends when it starts', () => {
    expect(nextSlotTimes([row('All day', '00:00', '23:59')])).toEqual({ start: '23:00', end: '23:59' });
  });
});
