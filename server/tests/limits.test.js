// MapMyDay · server/tests/limits.test.js
// The rate limits really count: the general /api limit, register (every try) and login (failed tries only).
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, app, env, makeUser, startDb, stopDb } from './helpers.js';

// The other test files run with the limits off (NODE_ENV=test). This file switches them on, as on
// the live site. middleware/rateLimit.js reads env.NODE_ENV on every request, so this is enough.
beforeAll(async () => {
  await startDb();
  env.NODE_ENV = 'production';
});
afterAll(async () => {
  env.NODE_ENV = 'test';
  await stopDb();
});

// trust proxy is 1 here (the default of TRUST_PROXY): the user's address is the one the host's proxy puts in X-Forwarded-For.
// Each test uses its own made-up address, so each one starts with a fresh count, exactly as two
// different people on the live site would.
const from = (ip) => ({
  get: (path) => api().get(path).set('X-Forwarded-For', ip),
  post: (path) => api().post(path).set('X-Forwarded-For', ip),
});

describe('the general /api limit: 300 requests per 15 minutes per address', () => {
  it('answers request 301 with 429 and our usual JSON, while another address is still served', async () => {
    const me = from('203.0.113.1');
    for (let i = 1; i <= 300; i++) {
      const res = await me.get('/api/auth/me'); // 401: no token, but every request counts
      if (res.status !== 401) throw new Error(`request ${i} answered ${res.status}`);
    }
    const blocked = await me.get('/api/auth/me');
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ success: false, message: 'Too many requests. Please try again later.' });

    expect((await from('203.0.113.2').get('/api/auth/me')).status).toBe(401); // someone else: not blocked
    expect((await from('203.0.113.1').get('/health')).status).toBe(200); // /health is outside /api
  }, 60_000);
});

// docs/bugs/BUG-002-shared-rate-limit.md: on Render, a request passes several machines. Each one adds
// the address it got the request from at the END of X-Forwarded-For: "visitor, Cloudflare, Render".
describe('behind several machines, as on the live server (BUG-002)', () => {
  // Braces: app.set() returns the app, and Vitest would call a returned function as clean-up.
  beforeAll(() => { app.set('trust proxy', 3); });
  afterAll(() => { app.set('trust proxy', env.TRUST_PROXY); });

  const CLOUDFLARE = '198.51.100.1';
  // pk is a code made from the address that was counted: the same code means the same counter.
  const counter = async (...addresses) => {
    const res = await api().get('/api/auth/me').set('X-Forwarded-For', addresses.join(', '));
    return /pk=:([^:]+):/.exec(res.headers['ratelimit-policy'])[1];
  };

  it('one visitor keeps one counter, whichever internal machine passes the request on', async () => {
    const first = await counter('203.0.113.50', CLOUDFLARE, '10.29.146.174');
    expect(await counter('203.0.113.50', CLOUDFLARE, '10.24.196.205')).toBe(first);
    expect(await counter('203.0.113.50', '198.51.100.2', '10.30.252.94')).toBe(first);
  });

  it('two visitors behind the same machines have separate counters', async () => {
    const first = await counter('203.0.113.51', CLOUDFLARE, '10.29.146.174');
    expect(await counter('203.0.113.52', CLOUDFLARE, '10.29.146.174')).not.toBe(first);
  });

  it('a made-up address in front of the real one changes nothing', async () => {
    const real = await counter('203.0.113.53', CLOUDFLARE, '10.29.146.174');
    expect(await counter('192.0.2.1', '203.0.113.53', CLOUDFLARE, '10.29.146.174')).toBe(real);
    expect(await counter('192.0.2.1', '192.0.2.2', '203.0.113.53', CLOUDFLARE, '10.29.146.174')).toBe(real);
  });
});

describe('register: 10 tries per hour per address, successful ones included', () => {
  it('counts good and bad sign-ups alike, and refuses the 11th', async () => {
    const me = from('203.0.113.10');
    for (let i = 1; i <= 3; i++) {
      const good = await me.post('/api/auth/register').send({ name: 'Real Person', email: `limit-${i}-${Date.now()}@example.com`, password: 'Password123!' });
      expect(good.status).toBe(201);
    }
    for (let i = 4; i <= 10; i++) {
      expect((await me.post('/api/auth/register').send({ name: 'x' })).status).toBe(400);
    }
    const eleventh = await me.post('/api/auth/register').send({ name: 'Real Person', email: `limit-11-${Date.now()}@example.com`, password: 'Password123!' });
    expect(eleventh.status).toBe(429);
    expect(eleventh.body.message).toMatch(/Too many sign-ups/);
  });
});

describe('login: 10 FAILED tries per 15 minutes per address', () => {
  it('does not count good logins, blocks after 10 failures, and then blocks even the right password', async () => {
    const { email, password } = await makeUser();
    const me = from('203.0.113.20');

    for (let i = 1; i <= 12; i++) expect((await me.post('/api/auth/login').send({ email, password })).status).toBe(200);
    for (let i = 1; i <= 10; i++) expect((await me.post('/api/auth/login').send({ email, password: 'Wrong-password-1' })).status).toBe(401);

    const blocked = await me.post('/api/auth/login').send({ email, password });
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toMatch(/Too many failed logins/);
  }, 60_000);
});
