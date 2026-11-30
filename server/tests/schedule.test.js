// MapMyDay · server/tests/schedule.test.js
// The day's schedule: saving a whole day, and above all that a bad save never erases the day.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { RAW_ERROR_TEXT, makeUser, startDb, stopDb } from './helpers.js';

const DAY = '2026-12-02';
let me;

beforeAll(async () => {
  await startDb();
  me = await makeUser();
});
afterAll(stopDb);

const slot = (title, start, end, extra = {}) => ({ title, slot_start_time: start, slot_end_time: end, ...extra });
const saveDay = (slots, date = DAY) => me.as.put(`/api/schedules/${date}`).send({ slots });
const readDay = async (date = DAY) => (await me.as.get(`/api/schedules/${date}`)).body.data.slots;

describe('saving a whole day', () => {
  it('saves the slots sorted by start, pads times to two digits and works out the length', async () => {
    const res = await saveDay([slot('Lunch', '12:00', '13:00'), slot('Gym', '6:5', '7:00')]);
    expect(res.status).toBe(200);
    const day = await readDay();
    expect(day.map((s) => [s.title, s.slot_start_time, s.slot_end_time, s.duration_minutes])).toEqual([
      ['Gym', '06:05', '07:00', 55],
      ['Lunch', '12:00', '13:00', 60],
    ]);
  });

  it('replaces the whole day: slots that are not sent are gone', async () => {
    await saveDay([slot('A', '09:00', '10:00'), slot('B', '10:00', '11:00')]); // touching is not overlapping
    await saveDay([slot('C', '14:00', '15:00')]);
    expect((await readDay()).map((s) => s.title)).toEqual(['C']);
  });

  it('POST / with { date, slots } does the same as PUT /:date', async () => {
    const res = await me.as.post('/api/schedules').send({ date: '2026-12-09', slots: [slot('Post', '08:00', '09:00')] });
    expect(res.status).toBe(200);
    expect((await readDay('2026-12-09')).map((s) => s.title)).toEqual(['Post']);
  });

  it('an empty list clears the day on purpose', async () => {
    await saveDay([slot('Soon gone', '08:00', '09:00')], '2026-12-10');
    expect((await saveDay([], '2026-12-10')).status).toBe(200);
    expect(await readDay('2026-12-10')).toEqual([]);
  });
});

// The rule that the old project broke: it deleted the day first and checked after.
describe('a bad save does not erase the day', () => {
  const GOOD_DAY = [slot('Keep me', '09:00', '10:00'), slot('Me too', '13:00', '14:00')];

  beforeEach(async () => {
    expect((await saveDay(GOOD_DAY)).status).toBe(200);
  });

  it.each([
    ['two slots that overlap', [slot('A', '11:00', '12:00'), slot('B', '11:30', '12:30')]],
    ['an end before the start', [slot('Backwards', '12:00', '11:00')]],
    ['an end equal to the start', [slot('Zero', '12:00', '12:00')]],
    ['a time that does not exist', [slot('Late', '23:30', '24:10')]],
    ['a time that is not a time', [slot('Odd', 'soon', '12:00')]],
    ['a missing title', [{ slot_start_time: '11:00', slot_end_time: '12:00' }]],
    ['a title over 255 characters', [slot('x'.repeat(256), '11:00', '12:00')]],
    ['a priority that is not on the list', [slot('A', '11:00', '12:00', { priority: 'mega' })]],
    // These two passed every check before Step 5.6 and failed only at the insert, after the delete:
    ['a duration sent as a list ([5])', [slot('A', '11:00', '12:00', { actual_duration_minutes: [5] })]],
    ['a routine id sent as a list', [slot('A', '11:00', '12:00', { routine_template: ['5f8d0d55b54764421b7156c9'] })]],
    ['a good slot followed by a bad one', [slot('Fine', '07:00', '08:00'), slot('Bad', '12:00', '11:00')]],
    ['more than 50 slots', Array.from({ length: 51 }, (_, i) => slot(`S${i}`, `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`, `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15 + 10).padStart(2, '0')}`))],
  ])('%s: 400, a plain message, and the day is unchanged', async (_, slots) => {
    const res = await saveDay(slots);
    expect(res.status).toBe(400);
    expect(res.text).not.toMatch(RAW_ERROR_TEXT);
    expect((await readDay()).map((s) => s.title)).toEqual(['Keep me', 'Me too']);
  });

  it('slots that is not a list: 400 and the day is unchanged', async () => {
    const res = await me.as.put(`/api/schedules/${DAY}`).send({ slots: { title: 'x' } });
    expect(res.status).toBe(400);
    expect(await readDay()).toHaveLength(2);
  });

  it('a date that does not exist (31 February) is refused', async () => {
    expect((await saveDay([slot('A', '09:00', '10:00')], '2026-02-31')).status).toBe(400);
  });
});

describe('changing one slot', () => {
  let slots;
  beforeEach(async () => {
    slots = (await saveDay([slot('First', '09:00', '10:00'), slot('Second', '11:00', '12:00')])).body.data.slots;
  });
  const first = () => slots.find((s) => s.title === 'First');

  it('moves a slot and works out the new length', async () => {
    const res = await me.as.patch(`/api/schedules/tasks/${first().id}`).send({ slot_start_time: '8:0', slot_end_time: '9:30' });
    expect(res.status).toBe(200);
    expect(res.body.data.slot).toMatchObject({ slot_start_time: '08:00', slot_end_time: '09:30', duration_minutes: 90 });
  });

  it('refuses a move into the next slot, and the slot stays where it was', async () => {
    const res = await me.as.patch(`/api/schedules/tasks/${first().id}`).send({ slot_end_time: '11:30' });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Second');
    expect((await readDay()).find((s) => s.title === 'First').slot_end_time).toBe('10:00');
  });

  it('refuses an end before the start', async () => {
    expect((await me.as.patch(`/api/schedules/tasks/${first().id}`).send({ slot_end_time: '08:00' })).status).toBe(400);
  });

  it('sets completed_at when done, and clears it when opened again', async () => {
    const done = await me.as.patch(`/api/schedules/tasks/${first().id}/status`).send({ status: 'completed' });
    expect(done.body.data.slot.completed_at).toEqual(expect.any(String));
    const open = await me.as.patch(`/api/schedules/tasks/${first().id}/status`).send({ status: 'pending' });
    expect(open.body.data.slot.completed_at).toBeNull();
  });

  it('deletes one slot, or the whole day', async () => {
    expect((await me.as.delete(`/api/schedules/tasks/${first().id}`)).status).toBe(200);
    expect((await readDay()).map((s) => s.title)).toEqual(['Second']);
    expect((await me.as.delete(`/api/schedules/${DAY}`)).body.data.deleted).toBe(1);
    expect(await readDay()).toEqual([]);
  });
});

describe('ranges', () => {
  it.each([
    ['31 days', '2026-12-01', '2026-12-31', 200],
    ['32 days', '2026-12-01', '2027-01-01', 400],
    ['an end before the start', '2026-12-10', '2026-12-01', 400],
    ['a day that does not exist', '2026-02-30', '2026-03-02', 400],
  ])('%s -> %i', async (_, start, end, status) => {
    expect((await me.as.get(`/api/schedules/range?start_date=${start}&end_date=${end}`)).status).toBe(status);
  });
});

describe('routines and the schedule stay in step', () => {
  it('a routine item becomes a slot; its status follows both ways; a day save keeps the link', async () => {
    const date = '2026-12-14';
    await me.as.post('/api/routines').send({ name: 'Morning', items: [{ title: 'Run', start_time: '06:00', end_time: '06:30' }] });
    const instance = (await me.as.get(`/api/routines/daily/${date}`)).body.data.instances[0];
    const [run] = await readDay(date);
    expect(run).toMatchObject({ title: 'Run', source: 'routine', routine_item_id: instance.items[0].id });

    // slot -> item
    await me.as.patch(`/api/schedules/tasks/${run.id}/status`).send({ status: 'completed' });
    let fresh = (await me.as.get(`/api/routines/daily/${date}`)).body.data.instances[0];
    expect(fresh.items[0].status).toBe('completed');

    // item -> slot
    await me.as.patch(`/api/routines/instances/${instance.id}/items/${instance.items[0].id}/complete`).send({ status: 'skipped' });
    expect((await readDay(date))[0].status).toBe('missed');

    // Save the whole day again, as the schedule editor does: the link must survive.
    const kept = (({ title, slot_start_time, slot_end_time, status, routine_template, routine_instance, routine_item_id, source }) =>
      ({ title, slot_start_time, slot_end_time, status, routine_template, routine_instance, routine_item_id, source }))((await readDay(date))[0]);
    await saveDay([kept, slot('Work', '09:00', '11:00')], date);
    await me.as.patch(`/api/schedules/tasks/${(await readDay(date))[0].id}/status`).send({ status: 'completed' });
    fresh = (await me.as.get(`/api/routines/daily/${date}`)).body.data.instances[0];
    expect(fresh.items[0].status).toBe('completed');
  });
});
