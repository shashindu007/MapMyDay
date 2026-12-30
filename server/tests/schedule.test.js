// MapMyDay · server/tests/schedule.test.js
// The day's schedule: saving a whole day, and above all that a bad save never erases the day.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach, vi } from 'vitest';
import { RAW_ERROR_TEXT, makeUser, model, startDb, stopDb } from './helpers.js';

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

// docs/design/UI-10-routines-and-planner.md
describe('routines keep what the user chose (UI-10)', () => {
  const step = (fields) => ({ title: 'Run', start_time: '06:30', end_time: '07:00', ...fields });
  const make = async (fields) => (await me.as.post('/api/routines').send({ name: 'R', items: [step()], ...fields })).body.data.routine;
  const change = async (id, fields) => (await me.as.put(`/api/routines/${id}`).send(fields)).body.data.routine;

  it('a new routine and a new category do not get the old blue; a chosen colour stays', async () => {
    expect((await make()).color).toBe('#A3157F');
    expect((await me.as.post('/api/categories').send({ name: 'Colour test', kind: 'spend' })).body.data.category.color).toBe('#A3157F');
    const old = await make({ color: '#3B82F6' });
    expect((await change(old.id, { name: 'Renamed' })).color).toBe('#3B82F6');
  });

  it('new times give a new length, also when the old length is sent along', async () => {
    const { id, items } = await make();
    expect(items[0].duration_minutes).toBe(30);
    const [longer] = (await change(id, { items: [{ ...items[0], end_time: '08:30' }] })).items;
    expect(longer).toMatchObject({ id: items[0].id, end_time: '08:30', duration_minutes: 120 });
  });

  it('a start with a length still gets its end, and a start alone stays alone', async () => {
    const { items } = await make({ items: [step({ end_time: null, duration_minutes: 45 }), step({ end_time: null, duration_minutes: null })] });
    expect(items.map((item) => item.end_time)).toEqual(['07:15', null]);
  });
});

// docs/bugs/BUG-003-deleted-routine-slot-returns.md
describe('a deleted routine slot stays deleted for that day (BUG-003)', () => {
  const date = '2026-12-15';
  const nextDay = '2026-12-16';
  let as;

  // A new user each time, with one routine of two timed items.
  beforeEach(async () => {
    ({ as } = await makeUser());
    await as.post('/api/routines').send({
      name: 'Morning',
      items: [
        { title: 'Walk', start_time: '06:00', end_time: '07:00' },
        { title: 'Read', start_time: '07:00', end_time: '07:30' },
      ],
    });
  });

  // Opening a day loads its routines first, as the Today page does.
  const openDay = async (day = date) => (await as.get(`/api/routines/daily/${day}`)).body.data.instances[0];
  const slotsOf = async (day = date) => (await as.get(`/api/schedules/${day}`)).body.data.slots;
  const titles = async (day = date) => (await slotsOf(day)).map((s) => s.title);
  const itemOf = (instance, title) => instance.items.find((item) => item.title === title);
  // What the schedule editor sends: every field of the slots it keeps.
  const saveAs = async (slots) => expect((await as.put(`/api/schedules/${date}`).send({ slots })).status).toBe(200);

  it('after deleting one slot, however often the day is opened, and other days stay normal', async () => {
    await openDay();
    const walk = (await slotsOf()).find((s) => s.title === 'Walk');
    await as.delete(`/api/schedules/tasks/${walk.id}`);

    await openDay();
    const instance = await openDay();
    expect(await titles()).toEqual(['Read']);
    // This pair tells the Today page to hide the item: placed once, and no slot now.
    expect(itemOf(instance, 'Walk')).toMatchObject({ slot_placed: true, scheduled_task: null, status: 'pending' });

    await openDay(nextDay);
    expect(await titles(nextDay)).toEqual(['Walk', 'Read']);
  });

  it('after saving the day without it, while the slots that were kept stay linked', async () => {
    await openDay();
    await saveAs((await slotsOf()).filter((s) => s.title !== 'Walk'));

    const instance = await openDay();
    expect(await titles()).toEqual(['Read']);
    const [read] = await slotsOf();
    expect(itemOf(instance, 'Read').scheduled_task).toBe(read.id);
  });

  it('after saving an empty day', async () => {
    await openDay();
    await saveAs([]);
    await openDay();
    expect(await titles()).toEqual([]);
  });

  it('after clearing the day', async () => {
    await openDay();
    expect((await as.delete(`/api/schedules/${date}`)).status).toBe(200);
    await openDay();
    expect(await titles()).toEqual([]);
  });

  it('but a day saved with its routine slots, moved ones too, neither loses nor doubles them', async () => {
    await openDay();
    const slots = await slotsOf();
    await saveAs(slots.map((s) => (s.title === 'Walk' ? { ...s, slot_start_time: '18:00', slot_end_time: '19:00' } : s)));

    const instance = await openDay();
    expect(await titles()).toEqual(['Read', 'Walk']);
    const walk = (await slotsOf())[1];

    // The link still works both ways.
    await as.patch(`/api/schedules/tasks/${walk.id}/status`).send({ status: 'completed' });
    expect(itemOf(await openDay(), 'Walk').status).toBe('completed');
    await as.patch(`/api/routines/instances/${instance.id}/items/${itemOf(instance, 'Walk').id}/complete`).send({ status: 'skipped' });
    expect((await slotsOf())[1].status).toBe('missed');
  });

  it('and an item that never got a slot is still placed when its time becomes free', async () => {
    await saveAs([slot('Meeting', '06:30', '06:45')]);
    const blocked = itemOf(await openDay(), 'Walk');
    expect(blocked).toMatchObject({ slot_placed: false, scheduled_task: null });
    expect(await titles()).toEqual(['Meeting', 'Read']);

    const meeting = (await slotsOf())[0];
    await as.delete(`/api/schedules/tasks/${meeting.id}`);
    await openDay();
    expect(await titles()).toEqual(['Walk', 'Read']);
  });

  it('also on a day saved before this fix, which has a link but no slot_placed', async () => {
    const instance = await openDay();
    await model('RoutineInstance').collection.updateMany({}, { $unset: { 'items.$[].slot_placed': '' } });
    await as.delete(`/api/schedules/tasks/${itemOf(instance, 'Walk').scheduled_task}`);
    await openDay();
    await openDay();
    expect(await titles()).toEqual(['Read']);
  });
});

// docs/bugs/BUG-004-mixed-day-saves.md. Timing differs each time, so these run 20 times, or wait for
// the exact moment with slowDown().
describe('requests for one day at the same moment (BUG-004)', () => {
  const TIMES = 20;
  let as;
  beforeEach(async () => {
    ({ as } = await makeUser());
  });
  afterEach(() => vi.restoreAllMocks());

  // The risky moment in the middle of a request is very short on a fast PC, so a test could pass by
  // luck. This makes one database step 60 ms slower, and says when a request has reached it:
  //   const reached = slowDown(ScheduleTask, 'insertMany');
  //   const saving = save(...).then((r) => r);  // .then: supertest sends nothing before it
  //   await reached();                          // now the old day is deleted, the new one not yet added
  const slowDown = (object, method) => {
    const original = object[method];
    let calls = 0;
    let seen = 0;
    vi.spyOn(object, method).mockImplementation(async function slow(...args) {
      calls += 1;
      await new Promise((resolve) => { setTimeout(resolve, 60); });
      return original.apply(this, args);
    });
    return async () => {
      await vi.waitFor(() => { if (calls === seen) throw new Error(`${method} was not reached`); }, { interval: 2, timeout: 5000 });
      seen = calls;
    };
  };
  const ScheduleTask = model('ScheduleTask');

  const dayOf = (i) => `2027-01-${String(i + 1).padStart(2, '0')}`;
  const save = (date, slots) => as.put(`/api/schedules/${date}`).send({ slots });
  const read = async (date) => (await as.get(`/api/schedules/${date}`)).body.data.slots;
  const titles = (slots) => slots.map((s) => s.title).join('+');
  const expectNoOverlap = (slots) => {
    for (let i = 1; i < slots.length; i++) expect(slots[i].slot_start_time >= slots[i - 1].slot_end_time).toBe(true);
  };

  const PHONE = [slot('Study', '09:00', '10:00'), slot('Lunch', '12:00', '13:00')];
  const PC = [slot('Gym', '09:30', '10:30'), slot('Nap', '12:30', '13:30')];

  it('two different saves leave one complete version', async () => {
    for (let i = 0; i < TIMES; i++) {
      const answers = await Promise.all([save(dayOf(i), PHONE), save(dayOf(i), PC)]);
      expect(answers.map((r) => r.status)).toEqual([200, 200]);
      expect(['Study+Lunch', 'Gym+Nap']).toContain(titles(await read(dayOf(i))));
    }
  });

  it('two identical saves both work (BUG-006)', async () => {
    for (let i = 0; i < TIMES; i++) {
      const answers = await Promise.all([save(dayOf(i), PHONE), save(dayOf(i), PHONE)]);
      expect(answers.map((r) => r.body.message ?? r.status)).toEqual([200, 200]);
      expect(titles(await read(dayOf(i)))).toBe('Study+Lunch');
    }
  });

  it('a read during a save shows the old day or the new day, never an empty or half one', async () => {
    await save(DAY, PHONE);
    const reached = slowDown(ScheduleTask, 'insertMany');
    const saving = save(DAY, PC).then((r) => r);
    await reached();
    expect(['Study+Lunch', 'Gym+Nap']).toContain(titles(await read(DAY)));
    expect((await saving).status).toBe(200);
  });

  it('two slots moved into the same free time: only one gets it', async () => {
    for (let i = 0; i < TIMES; i++) {
      const [a, b] = (await save(dayOf(i), [slot('A', '06:00', '07:00'), slot('B', '20:00', '21:00')])).body.data.slots;
      const move = (s, start, end) => as.patch(`/api/schedules/tasks/${s.id}`).send({ slot_start_time: start, slot_end_time: end });
      const answers = await Promise.all([move(a, '12:00', '13:00'), move(b, '12:30', '13:30')]);
      expect(answers.map((r) => r.status).sort()).toEqual([200, 400]);
      expectNoOverlap(await read(dayOf(i)));
    }
  });

  it('a save and a slot move never overlap, and the move is a clean yes or no', async () => {
    const [study] = (await save(DAY, PHONE)).body.data.slots;
    const reached = slowDown(ScheduleTask.prototype, 'save');
    const moving = as.patch(`/api/schedules/tasks/${study.id}`).send({ slot_start_time: '10:00', slot_end_time: '11:00' }).then((r) => r);
    await reached(); // the move has checked the day and is about to write
    expect((await save(DAY, PC)).status).toBe(200);
    expect((await moving).status).toBe(200);
    expect(titles(await read(DAY))).toBe('Gym+Nap');
  });

  it('a save while the day is opened for the first time does not overlap its routine', async () => {
    await as.post('/api/routines').send({ name: 'Morning', items: [{ title: 'Walk', start_time: '09:00', end_time: '10:00' }] });
    const reached = slowDown(ScheduleTask, 'insertMany');
    const saving = save(DAY, PC).then((r) => r);
    await reached();
    expect((await as.get(`/api/routines/daily/${DAY}`)).status).toBe(200);
    expect((await saving).status).toBe(200);
    expect(titles(await read(DAY))).toBe('Gym+Nap');
  });
});

// docs/bugs/BUG-007-slots-lose-their-id.md
describe('a slot stays the same slot when its day is saved (BUG-007)', () => {
  const ScheduleTask = model('ScheduleTask');
  let as;
  let today;
  beforeEach(async () => {
    ({ as } = await makeUser('Test User', { timezone: 'UTC' }));
    today = new Date().toISOString().slice(0, 10); // a focus session cannot be in the future
    await save([slot('Report', '09:00', '10:00'), slot('Lunch', '12:00', '13:00')]);
  });

  const save = (slots, date = today) => as.put(`/api/schedules/${date}`).send({ slots });
  const read = async (date = today) => (await as.get(`/api/schedules/${date}`)).body.data.slots;
  const find = async (title) => (await read()).find((s) => s.title === title);
  const tasks = async () => (await as.get('/api/tasks')).body.data.tasks.map((t) => t.title);
  const finishFocus = (slotId, extra = {}) =>
    as.post('/api/analytics/focus-session').send({
      client_id: 'session-0001', date: today, start_time: '09:00', end_time: '09:25', title: 'Report',
      target_minutes: 25, actual_minutes: 25, duration_minutes: 25, schedule_task: slotId, ...extra,
    });

  it('it keeps its id and creation time, a new slot gets its own id, and two slots can swap times', async () => {
    const [report, lunch] = await read();
    const swapped = [
      { ...report, slot_start_time: '12:00', slot_end_time: '13:00' },
      { ...lunch, slot_start_time: '09:00', slot_end_time: '10:00' },
      slot('Gym', '18:00', '19:00'),
    ];
    const answer = (await save(swapped)).body.data.slots;
    const after = await read();
    expect(after.map((s) => s.title)).toEqual(['Lunch', 'Report', 'Gym']);
    expect(after.slice(0, 2).map((s) => [s.id, s.createdAt])).toEqual([[lunch.id, lunch.createdAt], [report.id, report.createdAt]]);
    expect([report.id, lunch.id]).not.toContain(after[2].id);
    expect(answer.map((s) => s.id).sort()).toEqual(after.map((s) => s.id).sort()); // the editor gets the same ids back
  });

  it('a focus session completes its slot after the day was saved and the slot was moved', async () => {
    const report = await find('Report');
    const rows = (await read()).map((s) => (s.id === report.id ? { ...s, slot_start_time: '10:00', slot_end_time: '11:00' } : s));
    await save([...rows, slot('Gym', '18:00', '19:00')]);
    expect((await finishFocus(report.id)).status).toBe(201);
    expect(await find('Report')).toMatchObject({ status: 'completed', actual_duration_minutes: 25, slot_start_time: '10:00' });
    expect(await tasks()).toEqual([]); // no second copy of the same work
  });

  it('when the slot was really deleted, the work is still kept as a task', async () => {
    const report = await find('Report');
    await save((await read()).filter((s) => s.id !== report.id));
    expect((await finishFocus(report.id)).status).toBe(201);
    expect(await tasks()).toEqual(['Report']);
  });

  it('a completed slot keeps its completion time, and a changed status changes it', async () => {
    const report = await find('Report');
    const then = '2026-12-01T09:55:00.000Z';
    await as.patch(`/api/schedules/tasks/${report.id}/status`).send({ status: 'completed' });
    await ScheduleTask.updateOne({ _id: report.id }, { completed_at: new Date(then) });

    await save(await read());
    expect((await find('Report')).completed_at).toBe(then);

    const flip = { Report: 'pending', Lunch: 'completed' };
    await save((await read()).map((s) => ({ ...s, status: flip[s.title] })));
    expect((await find('Report')).completed_at).toBeNull();
    expect(Date.now() - new Date((await find('Lunch')).completed_at)).toBeLessThan(60_000);
  });

  it('a session that ends while the editor is open is not undone by saving: fields left out keep their value', async () => {
    const open = await read(); // the editor opens: everything is pending
    await finishFocus(open[0].id);
    // The editor sends no status and no minutes for a slot that exists (client: slotForSave).
    const sent = open.map(({ status: _s, actual_duration_minutes: _a, ...rest }) => ({ ...rest, title: `${rest.title}!` }));
    expect((await save(sent)).status).toBe(200);
    expect(await find('Report!')).toMatchObject({ status: 'completed', actual_duration_minutes: 25 });
    expect((await find('Report!')).completed_at).not.toBeNull();
    expect((await find('Lunch!')).status).toBe('pending');
  });

  it("an id that is not this user's slot on this day is ignored, and that other slot is not touched", async () => {
    const other = await makeUser('Other User');
    await other.as.put(`/api/schedules/${today}`).send({ slots: [slot('Private', '08:00', '09:00', { description: 'secret' })] });
    const theirs = (await other.as.get(`/api/schedules/${today}`)).body.data.slots[0];
    await save([slot('Tomorrow', '08:00', '09:00')], '2027-03-01');
    const [anotherDay] = await read('2027-03-01');
    const mine = await find('Report');

    const res = await save([
      slot('A', '01:00', '02:00', { id: theirs.id }),
      slot('B', '02:00', '03:00', { id: anotherDay.id }),
      slot('C', '03:00', '04:00', { id: '5f8d0d55b54764421b7156c9' }),
      slot('D', '04:00', '05:00', { id: mine.id }),
      slot('E', '05:00', '06:00', { id: mine.id }), // the same id again
    ]);
    expect(res.status).toBe(200);
    const after = await read();
    expect(after.map((s) => s.title)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(after[3].id).toBe(mine.id);
    const taken = [theirs.id, anotherDay.id, '5f8d0d55b54764421b7156c9', mine.id];
    for (const i of [0, 1, 2, 4]) expect(taken).not.toContain(after[i].id);
    expect(JSON.stringify(after)).not.toContain('secret');

    expect((await other.as.get(`/api/schedules/${today}`)).body.data.slots).toEqual([theirs]);
    expect(await read('2027-03-01')).toEqual([anotherDay]);
  });

  it.each([[['5f8d0d55b54764421b7156c9']], [{ $gt: '' }], ['abc'], [5]])('a bad id (%j) is refused and the day is unchanged', async (id) => {
    const before = await read();
    const res = await save([slot('Bad', '09:00', '10:00', { id })]);
    expect(res.status).toBe(400);
    expect(await read()).toEqual(before);
  });
});
