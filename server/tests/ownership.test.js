// MapMyDay · server/tests/ownership.test.js
// User A's data is A's alone: user B gets 404 for every item, sees none of it in lists, and cannot use it.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { makeUser, model, startDb, stopDb } from './helpers.js';

const Task = model('Task');
const ScheduleTask = model('ScheduleTask');
const Expense = model('Expense');

let A;
let B;
const mine = {}; // A's things, made once through the real routes

beforeAll(async () => {
  await startDb();
  A = await makeUser('Alice');
  B = await makeUser('Bob');

  mine.task = (await A.as.post('/api/tasks').send({ title: 'Alice task' })).body.data.task;
  mine.category = (await A.as.post('/api/categories').send({ name: 'Food', kind: 'spend' })).body.data.category;
  mine.expense = (await A.as.post('/api/wallet/expenses').send({ amount_cents: 1999, category: mine.category.id, date: '2026-11-10' })).body.data.expense;
  mine.budget = (await A.as.post('/api/wallet/budgets').send({ amount_cents: 50000, category: mine.category.id, period: '2026-11' })).body.data.budget;
  mine.routine = (await A.as.post('/api/routines').send({ name: 'Morning', items: [{ title: 'Run', start_time: '06:00', end_time: '06:30' }] })).body.data.routine;
  mine.instance = (await A.as.get('/api/routines/daily/2026-11-10')).body.data.instances[0];
  mine.slot = (await A.as.put('/api/schedules/2026-11-11').send({ slots: [{ title: 'Alice slot', slot_start_time: '09:00', slot_end_time: '10:00' }] })).body.data.slots[0];
});
afterAll(stopDb);

describe("user B and user A's items", () => {
  // Every route that takes an id. Someone else's item must look exactly like an item that does not exist.
  const routes = () => [
    ['GET', `/api/tasks/${mine.task.id}`],
    ['PUT', `/api/tasks/${mine.task.id}`, { title: 'Taken' }],
    ['PATCH', `/api/tasks/${mine.task.id}/status`, { status: 'completed' }],
    ['PATCH', `/api/tasks/${mine.task.id}/complete`],
    ['DELETE', `/api/tasks/${mine.task.id}`],
    ['GET', `/api/categories/${mine.category.id}`],
    ['PUT', `/api/categories/${mine.category.id}`, { name: 'Taken' }],
    ['DELETE', `/api/categories/${mine.category.id}`],
    ['PUT', `/api/wallet/expenses/${mine.expense.id}`, { amount_cents: 1 }],
    ['DELETE', `/api/wallet/expenses/${mine.expense.id}`],
    ['PUT', `/api/wallet/budgets/${mine.budget.id}`, { amount_cents: 1 }],
    ['DELETE', `/api/wallet/budgets/${mine.budget.id}`],
    ['GET', `/api/routines/${mine.routine.id}`],
    ['PUT', `/api/routines/${mine.routine.id}`, { name: 'Taken' }],
    ['PATCH', `/api/routines/${mine.routine.id}/activate`],
    ['DELETE', `/api/routines/${mine.routine.id}`],
    ['PATCH', `/api/routines/instances/${mine.instance.id}/items/${mine.instance.items[0].id}`, { notes: 'Taken' }],
    ['PATCH', `/api/routines/instances/${mine.instance.id}/items/${mine.instance.items[0].id}/complete`, { status: 'completed' }],
    ['PATCH', `/api/schedules/tasks/${mine.slot.id}`, { title: 'Taken' }],
    ['PATCH', `/api/schedules/tasks/${mine.slot.id}/status`, { status: 'completed' }],
    ['DELETE', `/api/schedules/tasks/${mine.slot.id}`],
  ];

  it('gets 404 on all 21 routes, and nothing of A changes', async () => {
    for (const [method, path, body] of routes()) {
      const res = await B.as[method.toLowerCase()](path).send(body);
      expect(res.status, `${method} ${path}`).toBe(404);
    }
    // Everything of A's is still there, unchanged.
    expect((await A.as.get(`/api/tasks/${mine.task.id}`)).body.data.task).toMatchObject({ title: 'Alice task', status: 'pending' });
    expect((await A.as.get(`/api/categories/${mine.category.id}`)).body.data.category.name).toBe('Food');
    expect((await A.as.get(`/api/routines/${mine.routine.id}`)).body.data.routine).toMatchObject({ name: 'Morning', is_active: true });
    expect((await ScheduleTask.findById(mine.slot.id)).toObject()).toMatchObject({ title: 'Alice slot', status: 'pending' });
    expect((await Expense.findById(mine.expense.id)).amount_cents).toBe(1999);
    const budgets = (await A.as.get('/api/wallet/budgets?period=2026-11')).body.data.budgets;
    expect(budgets[0].amount_cents).toBe(50000);
  });

  it("bulk delete with A's task ids deletes none of them", async () => {
    const res = await B.as.post('/api/tasks/bulk-delete').send({ ids: [mine.task.id] });
    expect(res.body.data.deleted).toBe(0);
    expect(await Task.exists({ _id: mine.task.id })).toBeTruthy();
  });

  it("cannot file an expense or a budget under A's category", async () => {
    expect((await B.as.post('/api/wallet/expenses').send({ amount_cents: 100, category: mine.category.id })).status).toBe(400);
    expect((await B.as.post('/api/wallet/budgets').send({ amount_cents: 100, category: mine.category.id })).status).toBe(400);
  });

  it("a focus session on A's slot does not touch it: B's work becomes B's own task", async () => {
    const res = await B.as.post('/api/analytics/focus-session').send({
      client_id: 'bob-session-0001', date: '2026-11-11', start_time: '09:00', end_time: '09:25',
      target_minutes: 25, actual_minutes: 25, duration_minutes: 25, title: 'Bob work', schedule_task: mine.slot.id,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.slot).toBeNull();
    expect(res.body.data.task.user).toBe(B.user.id);
    expect((await ScheduleTask.findById(mine.slot.id)).status).toBe('pending');
  });
});

describe("user B's lists", () => {
  it("never show A's data", async () => {
    const lists = await Promise.all([
      B.as.get('/api/tasks'),
      B.as.get('/api/categories'),
      B.as.get('/api/routines'),
      B.as.get('/api/schedules/2026-11-11'),
      B.as.get('/api/wallet/expenses?period=2026-11'),
      B.as.get('/api/wallet/budgets?period=2026-11'),
    ]);
    const [tasks, categories, routines, day, expenses, budgets] = lists.map((r) => r.body.data);
    expect(tasks.tasks.map((t) => t.title)).not.toContain('Alice task');
    expect(categories.categories).toEqual([]);
    expect(routines.routines).toEqual([]);
    expect(day.slots).toEqual([]);
    expect(expenses.expenses).toEqual([]);
    expect(budgets.budgets).toEqual([]);
  });

  it("never count A's data in the totals", async () => {
    const wallet = (await B.as.get('/api/wallet/summary?period=2026-11')).body.data;
    expect(wallet.totals.spent_cents).toBe(0);
    const summary = (await B.as.get('/api/analytics/summary')).body.data;
    expect(JSON.stringify(summary)).not.toContain('Alice');
  });
});

describe('the owner always comes from the token', () => {
  it('ignores user (and completed_at) sent in the body', async () => {
    const res = await B.as.post('/api/tasks').send({ title: 'Sneaky', user: A.user.id, completed_at: '2020-01-01' });
    expect(res.status).toBe(201);
    expect(res.body.data.task.user).toBe(B.user.id);
    expect(res.body.data.task.completed_at).toBeNull();
    expect((await A.as.get('/api/tasks')).body.data.tasks.map((t) => t.title)).not.toContain('Sneaky');
  });

  it('ignores user in an expense and in a day save', async () => {
    const expense = await B.as.post('/api/wallet/expenses').send({ amount_cents: 100, user: A.user.id });
    expect(expense.body.data.expense.user).toBe(B.user.id);
    const day = await B.as.put('/api/schedules/2026-11-12').send({ slots: [{ title: 'Mine', slot_start_time: '09:00', slot_end_time: '10:00', user: A.user.id }] });
    expect(day.body.data.slots[0].user).toBe(B.user.id);
  });
});
