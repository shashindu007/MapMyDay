// MapMyDay · server/tests/analytics.test.js
// BUG-001: one request with a far year froze the whole server. Now it is a quick 400, and the server keeps answering.
// BUG-001 fix · docs/bugs/BUG-001-server-freeze.md

// If this bug ever comes back, this file HANGS instead of failing: an endless loop also stops
// Vitest's own timer. The guards in utils/dates.js and statsService.fillDays are what prevent it.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, makeUser, startDb, stopDb, RAW_ERROR_TEXT } from './helpers.js';

let as;

beforeAll(async () => {
  await startDb();
  ({ as } = await makeUser());
});
afterAll(stopDb);

describe('far years (BUG-001)', () => {
  it.each([
    ['daily', '/api/analytics/daily/9999-12-31'],
    ['monthly', '/api/analytics/monthly?month=9999-12'],
    ['weekly', '/api/analytics/weekly?date=9999-12-31'], // was a 500
    ['daily, before 2000', '/api/analytics/daily/1999-12-31'],
    ['focus sessions', '/api/analytics/focus-sessions?start_date=9999-12-01&end_date=9999-12-31'],
    ['wallet summary', '/api/wallet/summary?period=9999-12'],
    ['wallet expenses', '/api/wallet/expenses?period=9999-12'],
  ])('%s with a far year answers 400 at once', async (_, path) => {
    const started = Date.now();
    const res = await as.get(path);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(JSON.stringify(res.body)).toMatch(/between 2000 and 2100/); // the user learns why
    expect(JSON.stringify(res.body)).not.toMatch(RAW_ERROR_TEXT);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('the server still answers afterwards', async () => {
    await as.get('/api/analytics/daily/9999-12-31');
    const health = await api().get('/health');
    expect(health.status).toBe(200);
  });

  it('a far year cannot be saved either', async () => {
    const res = await as.post('/api/tasks').send({ title: 'Far away', scheduled_date: '9999-12-31' });
    expect(res.status).toBe(400);
  });
});

describe('the edges of the allowed years still work', () => {
  it('the week of 2100-12-31 ends in 2101, and is still answered', async () => {
    const res = await as.get('/api/analytics/weekly?date=2100-12-31');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ from: '2100-12-26', to: '2101-01-01' });
    expect(res.body.data.days).toHaveLength(7);
  });

  it('the first and last allowed months', async () => {
    expect((await as.get('/api/analytics/monthly?month=2000-01')).status).toBe(200);
    const last = await as.get('/api/analytics/monthly?month=2100-12');
    expect(last.status).toBe(200);
    expect(last.body.data.days).toHaveLength(31);
  });
});

describe('ordinary requests are unchanged', () => {
  it('daily: one day with the usual fields', async () => {
    const res = await as.get('/api/analytics/daily/2026-11-18');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ date: '2026-11-18', total: 0, completed: 0, completion_rate: 0, focus_success_rate: 0 });
  });

  it('weekly across a new year: Sunday to Saturday', async () => {
    const res = await as.get('/api/analytics/weekly?date=2027-01-01');
    expect(res.status).toBe(200);
    expect(res.body.data.days.map((d) => d.date)).toEqual([
      '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
    ]);
  });

  it('monthly: every day of a leap February', async () => {
    const res = await as.get('/api/analytics/monthly?month=2028-02');
    expect(res.status).toBe(200);
    expect(res.body.data.days).toHaveLength(29);
  });

  it('trends: a whole year is still allowed', async () => {
    const res = await as.get('/api/analytics/trends?days=365');
    expect(res.status).toBe(200);
    expect(res.body.data.days).toHaveLength(365);
  });
});
