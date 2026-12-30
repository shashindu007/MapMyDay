// MapMyDay · server/tests/tasks.test.js
// GET /api/tasks: open tasks of any day, and ?completed_from, which looks at when a task was finished.
// UI-09 · docs/design/UI-09-tasks.md

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { makeUser, model, startDb, stopDb } from './helpers.js';

const Task = model('Task');
let me;
let other;

const titles = async (query, as = me.as) => (await as.get(`/api/tasks?${query}`)).body.data.tasks.map((t) => t.title).sort();

beforeAll(async () => {
  await startDb();
  me = await makeUser('Alice');
  other = await makeUser('Bob');
  const add = (user, title, scheduled_date, completed_at) =>
    Task.create({ user: user.user.id, title, scheduled_date, status: completed_at ? 'completed' : 'pending', completed_at });
  await add(me, 'Late', '2026-01-05');
  await add(me, 'Later', '2027-02-01');
  await add(me, 'No day', null);
  await add(me, 'Old plan, done now', '2026-01-05', new Date('2026-12-24T03:00:00Z'));
  await add(me, 'No day, done now', null, new Date('2026-12-18T00:00:00Z'));
  await add(me, 'Done before', '2026-12-24', new Date('2026-12-17T23:59:59Z'));
  await add(other, 'Bob, done now', '2026-12-24', new Date('2026-12-24T03:00:00Z'));
});
afterAll(stopDb);

describe('GET /api/tasks', () => {
  it('gives the open tasks of every day, also without a day', async () => {
    expect(await titles('status=pending')).toEqual(['Late', 'Later', 'No day']);
  });

  it('completed_from counts from the moment of finishing, whatever day it was planned for', async () => {
    expect(await titles('status=completed&completed_from=2026-12-18')).toEqual(['No day, done now', 'Old plan, done now']);
  });

  it("never shows another user's tasks", async () => {
    expect(await titles('completed_from=2026-12-18', other.as)).toEqual(['Bob, done now']);
  });

  it.each(['yesterday', '2026-02-30', '2026-12-18T00:00', ''])('refuses completed_from=%s', async (value) => {
    expect((await me.as.get(`/api/tasks?completed_from=${value}`)).status).toBe(400);
  });

  it('refuses two values at once', async () => {
    expect((await me.as.get('/api/tasks?completed_from=2026-12-18&completed_from=2026-12-19')).status).toBe(400);
  });
});
