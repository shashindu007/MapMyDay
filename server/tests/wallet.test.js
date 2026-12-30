// MapMyDay · server/tests/wallet.test.js
// Money rules that must never break: exact totals in cents, budget states, the category rules, and a focus session counted once.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { makeUser, model, startDb, stopDb } from './helpers.js';

const FocusSession = model('FocusSession');
const Task = model('Task');

beforeAll(startDb);
afterAll(stopDb);

describe('the month summary', () => {
  it('adds up exact cents per category, joins the budgets and gives each its state', async () => {
    const { as } = await makeUser();
    const food = (await as.post('/api/categories').send({ name: 'Food', kind: 'spend' })).body.data.category;
    const bus = (await as.post('/api/categories').send({ name: 'Bus', kind: 'spend' })).body.data.category;
    const books = (await as.post('/api/categories').send({ name: 'Books', kind: 'spend' })).body.data.category;

    // 10 x 0.10 is 1.00 exactly in cents (in floating point, 0.1 added ten times is 0.9999999999999999).
    for (let i = 0; i < 10; i++) await as.post('/api/wallet/expenses').send({ amount_cents: 10, category: food.id, date: '2026-11-03' });
    await as.post('/api/wallet/expenses').send({ amount_cents: 950, category: bus.id, date: '2026-11-04' });
    await as.post('/api/wallet/expenses').send({ amount_cents: 1200, category: books.id, date: '2026-11-05' });
    await as.post('/api/wallet/expenses').send({ amount_cents: 500, date: '2026-11-06' }); // no category
    await as.post('/api/wallet/expenses').send({ amount_cents: 99999, category: food.id, date: '2026-10-31' }); // another month

    await as.post('/api/wallet/budgets').send({ category: food.id, amount_cents: 5000, period: '2026-11' });
    await as.post('/api/wallet/budgets').send({ category: bus.id, amount_cents: 1000, period: '2026-11' });
    await as.post('/api/wallet/budgets').send({ category: books.id, amount_cents: 1000, period: '2026-11' });

    const { totals, categories } = (await as.get('/api/wallet/summary?period=2026-11')).body.data;
    const row = (name) => categories.find((c) => c.name === name);

    expect(row('Food')).toMatchObject({ spent_cents: 100, count: 10, budget_cents: 5000, remaining_cents: 4900, state: 'under' });
    expect(row('Bus')).toMatchObject({ spent_cents: 950, state: 'near', percent: 95 }); // 80% or more
    expect(row('Books')).toMatchObject({ spent_cents: 1200, remaining_cents: -200, state: 'over' });
    expect(row('Uncategorised')).toMatchObject({ category: null, spent_cents: 500, budget_cents: null, state: 'none' });
    expect(totals).toEqual({
      spent_cents: 2750, // October's 999.99 is not in November
      budget_cents: 7000,
      remaining_cents: 7000 - 2250, // spending with no category cannot use up a budget
      over_count: 1,
      expense_count: 13,
    });
  });

  it("today's spending counts only today, in the user's timezone", async () => {
    const { as } = await makeUser('Today', { timezone: 'Asia/Colombo' });
    await as.post('/api/wallet/expenses').send({ amount_cents: 250 }); // no date: today in Colombo
    await as.post('/api/wallet/expenses').send({ amount_cents: 999, date: '2020-01-01' });
    const today = (await as.get('/api/wallet/today')).body.data;
    expect(today).toMatchObject({ spent_cents: 250, count: 1 });
  });
});

describe('category and budget rules', () => {
  it('a spend category that still has expenses cannot be deleted (409); without them, its budgets go too', async () => {
    const { as } = await makeUser();
    const food = (await as.post('/api/categories').send({ name: 'Food', kind: 'spend' })).body.data.category;
    const expense = (await as.post('/api/wallet/expenses').send({ amount_cents: 100, category: food.id })).body.data.expense;
    await as.post('/api/wallet/budgets').send({ category: food.id, amount_cents: 1000 });

    expect((await as.delete(`/api/categories/${food.id}`)).status).toBe(409);
    await as.delete(`/api/wallet/expenses/${expense.id}`);
    expect((await as.delete(`/api/categories/${food.id}`)).status).toBe(200);
    expect((await as.get('/api/wallet/budgets')).body.data.budgets).toEqual([]);
  });

  it('a task category cannot hold money, and a category cannot change its kind', async () => {
    const { as } = await makeUser();
    const work = (await as.post('/api/categories').send({ name: 'Work', kind: 'task' })).body.data.category;
    expect((await as.post('/api/wallet/expenses').send({ amount_cents: 100, category: work.id })).status).toBe(400);
    const changed = await as.put(`/api/categories/${work.id}`).send({ name: 'Work', kind: 'spend' });
    expect(changed.body.data.category.kind).toBe('task');
  });

  it('one budget per category per month; updating changes only the amount', async () => {
    const { as } = await makeUser();
    const food = (await as.post('/api/categories').send({ name: 'Food', kind: 'spend' })).body.data.category;
    const budget = (await as.post('/api/wallet/budgets').send({ category: food.id, amount_cents: 1000, period: '2026-11' })).body.data.budget;
    expect((await as.post('/api/wallet/budgets').send({ category: food.id, amount_cents: 2000, period: '2026-11' })).status).toBe(400);
    expect((await as.post('/api/wallet/budgets').send({ category: food.id, amount_cents: 2000, period: '2026-12' })).status).toBe(201);

    const updated = (await as.put(`/api/wallet/budgets/${budget.id}`).send({ amount_cents: 1500, period: '2030-01' })).body.data.budget;
    expect(updated).toMatchObject({ amount_cents: 1500, period: '2026-11' });
  });
});

describe('a focus session is counted once (Step 4.2)', () => {
  const session = (extra) => ({
    client_id: 'same-session-01', date: '2026-11-20', start_time: '09:00', end_time: '09:50',
    target_minutes: 50, actual_minutes: 45, duration_minutes: 50, title: 'Deep work', ...extra,
  });

  it('sent twice (a lost answer, or two tabs), it completes the slot once and adds the minutes once', async () => {
    const { as, user } = await makeUser();
    const [slot] = (await as.put('/api/schedules/2026-11-20').send({ slots: [{ title: 'Deep work', slot_start_time: '09:00', slot_end_time: '10:00' }] })).body.data.slots;

    const first = await as.post('/api/analytics/focus-session').send(session({ schedule_task: slot.id }));
    const again = await as.post('/api/analytics/focus-session').send(session({ schedule_task: slot.id }));
    expect(first.status).toBe(201);
    expect(first.body.data.session.status).toBe('partial'); // 45 of 50: the server decides, not the browser
    expect(again.status).toBe(200);
    expect(again.body.data.duplicate).toBe(true);
    expect(again.body.data.slot).toMatchObject({ status: 'completed', actual_duration_minutes: 45 });
    expect(await FocusSession.countDocuments({ user: user.id })).toBe(1);
  });

  it('sent twice at the SAME moment, the database index still lets only one through', async () => {
    const { as, user } = await makeUser();
    const answers = await Promise.all([1, 2, 3].map(() => as.post('/api/analytics/focus-session').send(session({ client_id: 'race-session-01' }))));
    expect(answers.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect(await FocusSession.countDocuments({ user: user.id })).toBe(1);
    expect(await Task.countDocuments({ user: user.id })).toBe(1); // the ad-hoc work became ONE task
  });

  it('refuses a session from the future, and focused time over the target', async () => {
    const { as } = await makeUser();
    expect((await as.post('/api/analytics/focus-session').send(session({ client_id: 'future-001', date: '2099-01-01' }))).status).toBe(400);
    expect((await as.post('/api/analytics/focus-session').send(session({ client_id: 'too-much-01', actual_minutes: 60 }))).status).toBe(400);
  });
});
