// MapMyDay · server/tests/security.test.js
// The guide's Part 7 checklist (Step 5.6) as permanent tests: requests, input rules, list limits, errors, settings.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RAW_ERROR_TEXT, api, app, load, makeUser, model, startDb, stopDb } from './helpers.js';

const { errorHandler } = load('../src/middleware/errorHandler');
const Category = model('Category');
const RoutineTemplate = model('RoutineTemplate');
const Expense = model('Expense');
const FocusSession = model('FocusSession');
const Task = model('Task');

let me;
beforeAll(async () => {
  await startDb();
  me = await makeUser();
});
afterAll(stopDb);

describe('every request', () => {
  it("reads the user's real address from one proxy unless TRUST_PROXY says otherwise, so rate limits count people", () => {
    expect(app.get('trust proxy')).toBe(1);
  });

  it('refuses a JSON body over 100 KB with 413 and a plain message', async () => {
    const res = await me.as.put('/api/auth/update-profile').send({ bio: 'x'.repeat(110 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.message).toBe('The request is too large');
  });

  it('lets only the photo route read up to 300 KB (a bad 150 KB photo is a 400, not a 413)', async () => {
    const res = await me.as.put('/api/auth/profile-photo').send({ profile_image: 'x'.repeat(150 * 1024) });
    expect(res.status).toBe(400);
  });

  it('CORS allows our website and no other', async () => {
    const ours = await api().get('/health').set('Origin', 'http://localhost:5173');
    const other = await api().get('/health').set('Origin', 'https://evil.example');
    expect(ours.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sends the helmet headers and hides x-powered-by', async () => {
    const res = await api().get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('input rules', () => {
  it.each([
    ['?status=pending&status=completed', '/api/tasks?status=pending&status=completed'],
    ['a status that is not on the list', '/api/tasks?status=everything'],
    ['?kind twice', '/api/categories?kind=task&kind=spend'],
    ['?period twice', '/api/wallet/expenses?period=2026-11&period=2026-12'],
    ['?days twice', '/api/analytics/trends?days=7&days=8'],
    ['?start_date twice', '/api/schedules/range?start_date=2026-12-01&start_date=2026-12-02&end_date=2026-12-03'],
  ])('a query string value that is a list, or not on the list of choices, is refused: %s', async (_, path) => {
    expect((await me.as.get(path)).status).toBe(400);
  });

  it('?status[$ne]=x is only a strange NAME in Express 5, never an operator: the filter is not used', async () => {
    const fresh = await makeUser();
    await fresh.as.post('/api/tasks').send({ title: 'One', status: 'completed' });
    const res = await fresh.as.get('/api/tasks?status[$ne]=completed');
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(1); // all tasks: no "$ne" reached the database
  });

  it('accepts ids only as text: ["<id>"] is refused in all four body places', async () => {
    const fresh = await makeUser();
    const task = (await fresh.as.post('/api/tasks').send({ title: 'x' })).body.data.task;
    const cat = (await fresh.as.post('/api/categories').send({ name: 'Food', kind: 'spend' })).body.data.category;
    const answers = await Promise.all([
      fresh.as.post('/api/tasks/bulk-delete').send({ ids: [[task.id]] }),
      fresh.as.post('/api/wallet/expenses').send({ amount_cents: 100, category: [cat.id] }),
      fresh.as.post('/api/analytics/focus-session').send({
        client_id: 'session-id-list', date: '2026-11-20', start_time: '09:00', end_time: '09:25',
        target_minutes: 25, actual_minutes: 25, duration_minutes: 25, title: 'x', schedule_task: [task.id],
      }),
      fresh.as.put('/api/schedules/2026-12-02').send({ slots: [{ title: 'x', slot_start_time: '09:00', slot_end_time: '10:00', routine_instance: [task.id] }] }),
    ]);
    expect(answers.map((r) => r.status)).toEqual([400, 400, 400, 400]);
    expect(await Task.exists({ _id: task.id })).toBeTruthy();
  });

  it.each([
    ['19.99 (a fraction)', 19.99],
    ['"1999" (text)', '1999'],
    ['[1999] (a list)', [1999]],
    ['0', 0],
    ['-500', -500],
    ['more than the maximum', 100_000_000_001],
  ])('money must be a whole number of cents: %s is refused', async (_, amount) => {
    expect((await me.as.post('/api/wallet/expenses').send({ amount_cents: amount })).status).toBe(400);
  });

  it.each([
    ['a task', '/api/tasks', { title: 'x', scheduled_date: '2026-02-31' }],
    ['an expense', '/api/wallet/expenses', { amount_cents: 1, date: '2026-13-01' }],
    ['a schedule day (2026 has no 29 February)', '/api/schedules', { date: '2026-02-29', slots: [] }],
  ])('dates must be real days: %s with a day that does not exist is refused', async (_, path, body) => {
    expect((await me.as.post(path).send(body)).status).toBe(400);
  });

  it("times are kept as two digits: a task time '9:5' is refused (the schedule pads it instead)", async () => {
    expect((await me.as.post('/api/tasks').send({ title: 'x', scheduled_time: '9:5' })).status).toBe(400);
    expect((await me.as.post('/api/tasks').send({ title: 'x', scheduled_time: '09:05' })).status).toBe(201);
  });

  it.each([
    ['task title', 'post', '/api/tasks', { title: 'x'.repeat(256) }],
    ['task description', 'post', '/api/tasks', { title: 'ok', description: 'x'.repeat(2001) }],
    ['category name', 'post', '/api/categories', { name: 'x'.repeat(101) }],
    ['expense note', 'post', '/api/wallet/expenses', { amount_cents: 1, note: 'x'.repeat(201) }],
    ['bio', 'put', '/api/auth/update-profile', { bio: 'x'.repeat(501) }],
    ['timezone', 'put', '/api/auth/update-profile', { timezone: 'x'.repeat(200) }],
    ['routine name', 'post', '/api/routines', { name: 'x'.repeat(101) }],
    ['routine item notes', 'post', '/api/routines', { name: 'ok', items: [{ title: 'ok', notes: 'x'.repeat(501) }] }],
    ['focus goal', 'post', '/api/analytics/focus-session', {
      client_id: 'long-goal-01', date: '2026-11-20', start_time: '09:00', end_time: '09:25',
      target_minutes: 25, actual_minutes: 25, duration_minutes: 25, title: 'x', goal: 'x'.repeat(201),
    }],
    ['slot routine item id', 'put', '/api/schedules/2026-12-03', { slots: [{ title: 'ok', slot_start_time: '09:00', slot_end_time: '10:00', routine_item_id: 'x'.repeat(101) }] }],
  ])('every text has a maximum: a %s over it is refused', async (_, method, path, body) => {
    expect((await me.as[method](path).send(body)).status).toBe(400);
  });
});

describe('list limits', () => {
  // The big test data goes straight into the database: only the last request goes through the API.
  it('tasks come in pages of at most 100', async () => {
    const fresh = await makeUser();
    await Task.insertMany(Array.from({ length: 150 }, (_, i) => ({ user: fresh.user.id, title: `t${i}` })));
    const page1 = (await fresh.as.get('/api/tasks')).body.data;
    const page2 = (await fresh.as.get('/api/tasks?page=2')).body.data;
    expect([page1.tasks.length, page1.pages, page1.total, page2.tasks.length]).toEqual([100, 2, 150, 50]);
  });

  it('at most 100 categories of each kind', async () => {
    const fresh = await makeUser();
    await Category.insertMany(Array.from({ length: 100 }, (_, i) => ({ user: fresh.user.id, name: `c${i}`, kind: 'spend' })));
    const full = await fresh.as.post('/api/categories').send({ name: 'One more', kind: 'spend' });
    expect(full.status).toBe(400);
    expect(full.body.message).toMatch(/at most 100 spending categories/);
    expect((await fresh.as.post('/api/categories').send({ name: 'Work', kind: 'task' })).status).toBe(201);
  });

  it('at most 50 routines', async () => {
    const fresh = await makeUser();
    await RoutineTemplate.insertMany(Array.from({ length: 50 }, (_, i) => ({ user: fresh.user.id, name: `r${i}`, is_active: false })));
    const res = await fresh.as.post('/api/routines').send({ name: 'One more' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/at most 50/);
  });

  it('at most 1,000 expenses a month, also when one is moved into a full month', async () => {
    const fresh = await makeUser();
    await Expense.insertMany(Array.from({ length: 999 }, () => ({ user: fresh.user.id, amount_cents: 1, date: '2026-10-15' })));
    const last = await fresh.as.post('/api/wallet/expenses').send({ amount_cents: 1, date: '2026-10-16' });
    const tooMany = await fresh.as.post('/api/wallet/expenses').send({ amount_cents: 1, date: '2026-10-17' });
    const elsewhere = (await fresh.as.post('/api/wallet/expenses').send({ amount_cents: 1, date: '2026-09-01' })).body.data.expense;
    const moveIn = await fresh.as.put(`/api/wallet/expenses/${elsewhere.id}`).send({ date: '2026-10-20' });
    const inside = await fresh.as.put(`/api/wallet/expenses/${last.body.data.expense.id}`).send({ date: '2026-10-30' });
    expect([last.status, tooMany.status, moveIn.status, inside.status]).toEqual([201, 400, 400, 200]);
  });

  it('the focus-sessions list sends at most 1,000, and says when there were more', async () => {
    const fresh = await makeUser();
    await FocusSession.insertMany(Array.from({ length: 1001 }, (_, i) => ({
      user: fresh.user.id, client_id: `bulk-session-${i}`, date: '2026-09-10', start_time: '09:00', end_time: '09:25',
      duration_minutes: 25, target_minutes: 25, actual_minutes: 25, status: 'completed', title: 'x',
    })));
    const res = (await fresh.as.get('/api/analytics/focus-sessions?start_date=2026-09-01&end_date=2026-09-30')).body.data;
    expect(res.sessions).toHaveLength(1000);
    expect(res.truncated).toBe(true);
  });

  it.each([
    ['analytics: 366 days', '/api/analytics/trends?days=366', 400],
    ['analytics: 365 days', '/api/analytics/trends?days=365', 200],
    ['focus sessions: a year and a day', '/api/analytics/focus-sessions?start_date=2026-01-01&end_date=2027-01-01', 400],
    ['focus sessions: a year', '/api/analytics/focus-sessions?start_date=2026-01-01&end_date=2026-12-31', 200],
  ])('date ranges are limited: %s -> %i', async (_, path, status) => {
    expect((await me.as.get(path)).status).toBe(status);
  });
});

describe('errors', () => {
  it.each([
    ['broken JSON', () => me.as.post('/api/tasks').set('Content-Type', 'application/json').send('{"title": "broken'), 400],
    ['an id that is not an id', () => me.as.get('/api/tasks/not-an-id'), 400],
    ['a route that does not exist', () => me.as.get('/api/nothing-here'), 404],
    ['a type Mongoose cannot read', () => me.as.put('/api/auth/update-profile').send({ notification_preferences: { lead_minutes: [5] } }), 400],
  ])('%s: a clean 4xx with no stack trace and no database words', async (_, send, status) => {
    const res = await send();
    expect(res.status).toBe(status);
    expect(res.body.success).toBe(false);
    expect(res.text).not.toMatch(RAW_ERROR_TEXT);
  });

  it('two identical categories at the same moment: the database index stops one, with a friendly 400', async () => {
    const fresh = await makeUser();
    const [a, b] = await Promise.all([1, 2].map(() => fresh.as.post('/api/categories').send({ name: 'Twin', kind: 'task' })));
    expect([a.status, b.status].sort()).toEqual([201, 400]);
    expect([a, b].find((r) => r.status === 400).body.message).toBe('A category with this name already exists');
  });

  // The handler itself, with errors that the API cannot easily be made to throw.
  const handle = (err) => {
    const out = {};
    const res = { status(s) { out.status = s; return this; }, json(body) { out.body = body; } };
    const log = console.error;
    console.error = () => {}; // a 500 is logged on purpose; keep the test output clean
    try { errorHandler(err, {}, res, () => {}); } finally { console.error = log; }
    return out;
  };

  it('a crash answers 500 "Server error" and nothing more', () => {
    const out = handle(new Error('secret: C:\\server\\db.js line 4'));
    expect(out).toEqual({ status: 500, body: { success: false, message: 'Server error' } });
  });

  it('every 5xx hides its message, not only 500', () => {
    expect(handle(Object.assign(new Error('db host 10.0.0.5 is down'), { status: 503 })).body.message).toBe('Server error');
  });

  it.each([
    [{ user: 'u', scheduled_date: '2026-12-02', slot_start_time: '09:00' }, 'Another slot already starts at this time'],
    [{ email: 'secret@example.com' }, 'Email is already registered'],
    [{ user: 'u', kind: 'spend', name: 'Food' }, 'A category with this name already exists'],
    [{ user: 'u', client_id: 'abc' }, 'This already exists'],
  ])('a duplicate key %o becomes a friendly 400 that never shows the value', (keyValue, message) => {
    const out = handle({ code: 11000, keyValue });
    expect(out.status).toBe(400);
    expect(out.body.message).toBe(message);
    expect(JSON.stringify(out.body)).not.toContain('secret@');
  });
});

// BUG-006: insertMany gives another kind of duplicate error than save(), with no keyValue in it.
describe('a duplicate among several slots added at once', () => {
  it('says that another slot starts at this time, and never shows the value', async () => {
    const ScheduleTask = model('ScheduleTask');
    const one = () => ({ user: me.user.id, scheduled_date: '2027-02-01', slot_start_time: '09:00', slot_end_time: '10:00', title: 'Secret plan', duration_minutes: 60 });
    const err = await ScheduleTask.insertMany([one(), one()]).catch((e) => e);
    expect(err.code).toBe(11000);

    let status;
    let body;
    errorHandler(err, {}, { status(s) { status = s; return this; }, json(b) { body = b; } }, () => {});
    expect(status).toBe(400);
    expect(body.message).toBe('Another slot already starts at this time');
    expect(JSON.stringify(body)).not.toMatch(/Secret|2027-02-01|E11000/);
  });
});

describe('settings checked when the server starts (config/env.js)', () => {
  const serverDir = fileURLToPath(new URL('..', import.meta.url));
  // A separate Node process loads env.js with these settings. dotenv never overwrites what is set here.
  const start = (settings) =>
    spawnSync(process.execPath, ['-e', "require('./src/config/env'); console.log('started')"], {
      cwd: serverDir,
      env: { ...process.env, MONGODB_URI: 'mongodb://127.0.0.1:1/x', JWT_SECRET: 'k'.repeat(48), CORS_ORIGIN: 'http://localhost:5173', ...settings },
      encoding: 'utf8',
    });

  it('starts with good settings', () => {
    expect(start({}).stdout).toContain('started');
  });

  it.each(['0', '1', '3', '10', ''])('starts with TRUST_PROXY=%o (BUG-002)', (TRUST_PROXY) => {
    expect(start({ TRUST_PROXY }).stdout).toContain('started');
  });

  it.each([
    ['a JWT_SECRET shorter than 32 characters', { JWT_SECRET: 'short-secret' }, /at least 32 characters/],
    ['the example JWT_SECRET from .env.example', { JWT_SECRET: 'replace-with-a-long-random-string' }, /at least 32 characters/],
    ['CORS_ORIGIN=*', { CORS_ORIGIN: 'http://localhost:5173,*' }, /cannot be \*/],
    // 'true' would let every visitor choose the address we count (BUG-002).
    ...['true', '-1', '1.5', '11', 'abc'].map((v) => [`TRUST_PROXY=${v}`, { TRUST_PROXY: v }, /TRUST_PROXY must be a whole number from 0 to 10/]),
  ])('stops with a clear message for %s', (_, settings, message) => {
    const run = start(settings);
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(message);
  });
});
