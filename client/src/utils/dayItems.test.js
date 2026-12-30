// MapMyDay · client/src/utils/dayItems.test.js
// Tests for what is on a day and how it is counted, and for what the editor sends.
// BUG-003, BUG-007, UI-07 · docs/bugs/, docs/design/UI-07-calendar.md

import { describe, expect, it } from 'vitest';
import { bucketDayItems, dayOf, dotsFor, joinDay, openItems, routineItemsWithoutSlot, runsOn, slotForSave, summarizeDay } from './dayItems';

const item = (title, extra = {}) => ({
  id: title,
  title,
  status: 'pending',
  start_time: '06:00',
  end_time: '07:00',
  scheduled_task: null,
  slot_placed: false,
  ...extra,
});
const titles = (...items) => routineItemsWithoutSlot([{ id: 'day-1', name: 'Morning', items }]).map((i) => i.title);

// ---------- UI-07 ----------
const TODAY = '2026-12-30'; // a Wednesday
const slot = (start, end, status = 'pending') => ({ id: `s${start}`, title: `Slot ${start}`, slot_start_time: start, slot_end_time: end, status });
const task = (date, extra = {}) => ({ id: `t${date}`, title: 'Task', scheduled_date: date, scheduled_time: null, status: 'pending', ...extra });
const instances = [{ id: 'day-1', name: 'Home', items: [item('Water', { start_time: null, end_time: null, status: 'completed' }), item('Run', { scheduled_task: 's06:00', slot_placed: true })] }];
const daily = { id: 'r1', name: 'Home', is_active: true, recurrence: { type: 'daily', days_of_week: [] }, items: [{}, {}] };

describe('dayOf', () => {
  const slots = [slot('09:00', '10:00', 'completed'), slot('06:00', '07:00')];
  const tasks = [task(TODAY), task('2026-12-29'), task('2026-12-31')];

  it('counts today exactly like the Today page', () => {
    const day = dayOf({ date: TODAY, today: TODAY, slots, tasks, instances, routines: [daily] });
    const page = summarizeDay(joinDay({ date: TODAY, slots, tasks, instances }), 600);
    expect([day.total, day.done]).toEqual([page.total, page.done]);
    expect([day.total, day.done]).toEqual([4, 2]); // 2 slots, 1 task, 1 step without a time
  });

  it('puts what has no time after what has one', () => {
    const day = dayOf({ date: TODAY, today: TODAY, slots, tasks, instances });
    expect(day.items.map((i) => i.title)).toEqual(['Slot 06:00', 'Slot 09:00', 'Task', 'Water']);
  });

  it('a day that is over: the steps are only a number, and what is loaded for another day is not used', () => {
    const row = { routine_total: 3, routine_completed: 1 };
    const day = dayOf({ date: '2026-12-29', today: TODAY, slots, tasks, instances, routines: [daily], row });
    expect(day).toMatchObject({ steps: { total: 3, done: 1 }, planned: [], total: 6, done: 2 });
  });

  it('a day to come: the steps of its routines count, a switched-off routine does not', () => {
    const off = { ...daily, id: 'r2', is_active: false };
    const day = dayOf({ date: '2026-12-31', today: TODAY, tasks, routines: [daily, off], row: { routine_total: 9, routine_completed: 9 } });
    expect(day).toMatchObject({ steps: { total: 0, done: 0 }, planned: [daily], total: 3, done: 0 });
  });

  it('works with nothing loaded yet', () => {
    for (const date of ['2026-12-29', TODAY, '2026-12-31']) expect(dayOf({ date, today: TODAY })).toMatchObject({ items: [], total: 0, done: 0 });
  });
});

describe('runsOn', () => {
  const on = (recurrence) => runsOn({ days_of_week: [], ...recurrence }, TODAY);
  it('follows the kind of routine', () => {
    expect([on({ type: 'daily' }), on({ type: 'weekdays' }), on({ type: 'weekends' })]).toEqual([true, true, false]);
    expect([on({ type: 'custom', days_of_week: [3] }), on({ type: 'custom', days_of_week: [2] })]).toEqual([true, false]);
  });
  it('only between its first and last day', () => {
    expect([on({ type: 'daily', start_date: '2026-12-31' }), on({ type: 'daily', end_date: '2026-12-29' })]).toEqual([false, false]);
    expect(on({ type: 'daily', start_date: TODAY, end_date: TODAY })).toBe(true);
  });
});

describe('openItems', () => {
  it('starts with now, then later, then any time; what is over comes last; nothing is lost', () => {
    const items = joinDay({ date: TODAY, slots: [slot('06:00', '07:00'), slot('08:00', '09:00', 'completed'), slot('09:30', '10:30'), slot('12:00', '13:00'), slot('14:00', '15:00', 'missed')], tasks: [task(TODAY)] });
    const open = openItems(items, 600); // 10:00
    expect(open.map((i) => i.title)).toEqual(['Slot 09:30', 'Slot 12:00', 'Task', 'Slot 06:00']);
    const { completed, incomplete } = bucketDayItems(items, 600);
    expect(open.length + completed.length + incomplete.length).toBe(items.length);
  });
});

describe('dotsFor', () => {
  it('0, 1 to 2, 3 to 5, 6 or more', () => {
    expect([0, 1, 2, 3, 5, 6, 40].map(dotsFor)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });
});

describe('slotForSave (BUG-007)', () => {
  it('leaves out what the editor cannot change for a slot that exists, and keeps the rest', () => {
    const row = { key: 'k1', id: 'k1', title: 'Report', status: 'pending', actual_duration_minutes: null, routine_item_id: 'r1' };
    expect(slotForSave(row)).toEqual({ id: 'k1', title: 'Report', routine_item_id: 'r1' });
  });

  it('sends a new slot whole, without the key of its row', () => {
    expect(slotForSave({ key: 'new-1', title: 'Gym', status: 'pending' })).toEqual({ title: 'Gym', status: 'pending' });
  });
});

describe('routineItemsWithoutSlot', () => {
  it('hides an item whose slot the user deleted (BUG-003)', () => {
    expect(titles(item('Walk', { slot_placed: true }))).toEqual([]);
  });

  it('hides an item that has a slot, because the slot itself is on the page', () => {
    expect(titles(item('Walk', { scheduled_task: 'slot-1', slot_placed: true }))).toEqual([]);
    expect(titles(item('Walk', { scheduled_task: 'slot-1', slot_placed: undefined }))).toEqual([]); // older data
  });

  it('shows an item that never got a slot: no times, its time was taken, or older data', () => {
    expect(
      titles(item('Water', { start_time: null, end_time: null }), item('Blocked'), item('Older', { slot_placed: undefined })),
    ).toEqual(['Water', 'Blocked', 'Older']);
  });

  it('gives each item the common shape, with the routine name as its category', () => {
    const [walk] = routineItemsWithoutSlot([{ id: 'day-1', name: 'Morning', items: [item('Walk')] }]);
    expect(walk).toMatchObject({ kind: 'routine-item', instanceId: 'day-1', category: 'Morning', startMinutes: 360, endMinutes: 420 });
    expect(routineItemsWithoutSlot([])).toEqual([]);
  });
});
