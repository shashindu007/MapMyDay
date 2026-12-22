// MapMyDay · client/src/utils/dayItems.test.js
// Tests for which routine items the Today page lists itself, and for what the editor sends.
// BUG-003, BUG-007 · docs/bugs/

import { describe, expect, it } from 'vitest';
import { routineItemsWithoutSlot, slotForSave } from './dayItems';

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
