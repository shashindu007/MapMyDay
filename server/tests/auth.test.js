// MapMyDay · server/tests/auth.test.js
// Accounts: register, login, the login guard, change password, logout, profile and photo.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, asToken, env, load, makeUser, model, startDb, stopDb } from './helpers.js';

const jwt = load('jsonwebtoken');
const User = model('User');
const Expense = model('Expense');

beforeAll(startDb);
afterAll(stopDb);

// A token made by hand, signed like the server's own unless the test changes something.
const handMadeToken = (userId, { type = 'access', tv = 0, secret = env.JWT_SECRET, ...options } = {}) =>
  jwt.sign({ sub: userId, type, tv }, secret, { algorithm: 'HS256', ...options });

describe('register', () => {
  it('creates the account, answers 201 with the user and a token, and never sends the hash', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'Nimal', email: '  Nimal@Example.COM ', password: 'Password123!' });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ name: 'Nimal', email: 'nimal@example.com', currency: 'LKR', timezone: 'UTC' });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|profile_image|\$2[aby]\$/);
  });

  it('stores the password only as a bcrypt hash (12 rounds)', async () => {
    const { user } = await makeUser();
    const saved = await User.findById(user.id).select('+passwordHash');
    expect(saved.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(saved.passwordHash).not.toContain('Password123!');
  });

  it('refuses an email that is already registered, in any capitals', async () => {
    const { email } = await makeUser();
    const res = await api().post('/api/auth/register').send({ name: 'Copy', email: email.toUpperCase(), password: 'Password123!' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Email is already registered');
  });

  it.each([
    ['a short password', { password: 'short' }, 'password'],
    ['a password over 72 bytes (bcrypt would cut it)', { password: 'é'.repeat(37) }, 'password'],
    ['a bad email', { email: 'not-an-email' }, 'email'],
    ['a one-letter name', { name: 'A' }, 'name'],
    ['an email that is an object', { email: { $gt: '' } }, 'email'],
    ['a currency that is not on the list', { currency: 'BTC' }, 'currency'],
  ])('refuses %s with a message under that field', async (_, change, field) => {
    const res = await api().post('/api/auth/register').send({ name: 'Valid Name', email: `ok-${Date.now()}@example.com`, password: 'Password123!', ...change });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });
});

describe('login', () => {
  it('logs in with the right password and gives a token that works', async () => {
    const { email, password } = await makeUser();
    const res = await api().post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    const me = await asToken(res.body.data.token).get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email);
  });

  it('gives the SAME answer for a wrong email and a wrong password, so nobody can learn who has an account', async () => {
    const { email } = await makeUser();
    const wrongEmail = await api().post('/api/auth/login').send({ email: 'nobody-here@example.com', password: 'Password123!' });
    const wrongPassword = await api().post('/api/auth/login').send({ email, password: 'Wrong-password-1' });
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.body).toEqual(wrongPassword.body);
  });

  it('refuses an email sent as an object (a database operator), before any query', async () => {
    const res = await api().post('/api/auth/login').send({ email: { $ne: null }, password: 'x' });
    expect(res.status).toBe(400);
  });
});

describe('the login guard (requireAuth)', () => {
  let user;
  beforeAll(async () => ({ user } = await makeUser()));

  it('answers 401 with no token, and with a token that is not a JWT', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await asToken('not-a-token').get('/api/auth/me')).status).toBe(401);
  });

  it('accepts a correct hand-made token (so the refusals below are about one change only)', async () => {
    expect((await asToken(handMadeToken(user.id)).get('/api/auth/me')).status).toBe(200);
  });

  it.each([
    ['of another type', { type: 'refresh' }],
    ['signed with another secret', { secret: 'x'.repeat(64) }],
    ['with an old tokenVersion', { tv: 5 }],
    ['that has expired', { expiresIn: -10 }],
  ])('refuses a token %s', async (_, change) => {
    expect((await asToken(handMadeToken(user.id, change)).get('/api/auth/me')).status).toBe(401);
  });

  it('refuses an unsigned token (alg "none")', async () => {
    const part = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
    const unsigned = `${part({ alg: 'none', typ: 'JWT' })}.${part({ sub: user.id, type: 'access', tv: 0 })}.`;
    expect((await asToken(unsigned).get('/api/auth/me')).status).toBe(401);
  });

  it('refuses the token of a deleted account', async () => {
    const gone = await makeUser();
    await User.deleteOne({ _id: gone.user.id });
    expect((await gone.as.get('/api/auth/me')).status).toBe(401);
  });
});

describe('change password', () => {
  it('a wrong current password answers 400 (not 401, so the website does not log out) and changes nothing', async () => {
    const { as, email, password } = await makeUser();
    const res = await as.put('/api/auth/change-password').send({ currentPassword: 'Wrong-password-1', newPassword: 'Password456!' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('currentPassword');
    expect((await as.get('/api/auth/me')).status).toBe(200);
    expect((await api().post('/api/auth/login').send({ email, password })).status).toBe(200);
  });

  it('cancels every old token; the new token and the new password work', async () => {
    const { as, email, password } = await makeUser();
    const otherDevice = await api().post('/api/auth/login').send({ email, password });

    const res = await as.put('/api/auth/change-password').send({ currentPassword: password, newPassword: 'Password456!' });
    expect(res.status).toBe(200);

    expect((await as.get('/api/auth/me')).status).toBe(401); // this device's old token
    expect((await asToken(otherDevice.body.data.token).get('/api/auth/me')).status).toBe(401); // the other device
    expect((await asToken(res.body.data.token).get('/api/auth/me')).status).toBe(200); // the new one
    expect((await api().post('/api/auth/login').send({ email, password })).status).toBe(401);
    expect((await api().post('/api/auth/login').send({ email, password: 'Password456!' })).status).toBe(200);
  });

  it('refuses a new password that is the same as the current one', async () => {
    const { as, password } = await makeUser();
    const res = await as.put('/api/auth/change-password').send({ currentPassword: password, newPassword: password });
    expect(res.status).toBe(400);
  });
});

describe('logout', () => {
  it('cancels the token', async () => {
    const { as } = await makeUser();
    expect((await as.post('/api/auth/logout')).status).toBe(200);
    expect((await as.get('/api/auth/me')).status).toBe(401);
  });
});

describe('update profile', () => {
  it('changes only the allowed fields: tokenVersion, passwordHash and the photo in the body are ignored', async () => {
    const { as, user } = await makeUser();
    const res = await as.put('/api/auth/update-profile').send({ bio: 'Hello', tokenVersion: 99, passwordHash: 'x', profile_image: 'x', _id: 'x' });
    expect(res.status).toBe(200);
    const saved = await User.findById(user.id).select('+passwordHash +profile_image');
    expect(saved.bio).toBe('Hello');
    expect(saved.tokenVersion).toBe(0);
    expect(saved.passwordHash).toMatch(/^\$2/);
    expect(saved.profile_image).toBe('');
    expect((await as.get('/api/auth/me')).status).toBe(200); // the token still works
  });

  it('sends only the settings that changed; the others keep their values', async () => {
    const { as } = await makeUser();
    await as.put('/api/auth/update-profile').send({ notification_preferences: { lead_minutes: 15 } });
    const res = await as.put('/api/auth/update-profile').send({ notification_preferences: { quiet_hours: { enabled: true } } });
    expect(res.body.data.user.notification_preferences).toMatchObject({ lead_minutes: 15, quiet_hours: { enabled: true, start: '22:00', end: '07:00' } });
  });

  it('runs the schema rules on the update: an unknown timezone is refused', async () => {
    const { as } = await makeUser();
    const res = await as.put('/api/auth/update-profile').send({ timezone: 'Mars/Base' });
    expect(res.status).toBe(400);
  });

  it('refuses a currency change while the wallet has data, and allows it while empty', async () => {
    const { as, user } = await makeUser();
    expect((await as.put('/api/auth/update-profile').send({ currency: 'USD' })).status).toBe(200);
    await Expense.create({ user: user.id, amount_cents: 100, date: '2026-11-01' });
    const res = await as.put('/api/auth/update-profile').send({ currency: 'EUR' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('currency');
  });

  it("refuses another account's email", async () => {
    const other = await makeUser();
    const { as } = await makeUser();
    const res = await as.put('/api/auth/update-profile').send({ email: other.email });
    expect(res.status).toBe(400);
  });
});

describe('profile photo', () => {
  const png = (extra = 8) => `data:image/png;base64,${Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(extra, 1)]).toString('base64')}`;

  it('saves a real PNG, keeps it out of /me, and sends it only from GET /profile-photo', async () => {
    const { as } = await makeUser();
    const saved = await as.put('/api/auth/profile-photo').send({ profile_image: png() });
    expect(saved.status).toBe(200);
    expect(saved.body.data.user).not.toHaveProperty('profile_image');
    expect(saved.body.data.user.photo_updated_at).toEqual(expect.any(String));

    const me = await as.get('/api/auth/me');
    expect(me.body.data.user).not.toHaveProperty('profile_image');
    expect((await as.get('/api/auth/profile-photo')).body.data.profile_image).toBe(png());

    await as.delete('/api/auth/profile-photo');
    expect((await as.get('/api/auth/profile-photo')).body.data.profile_image).toBe('');
    expect((await as.get('/api/auth/me')).body.data.user.photo_updated_at).toBeNull();
  });

  it.each([
    ['an SVG (it can hold a script)', `data:image/svg+xml;base64,${Buffer.from('<svg onload="alert(1)"/>').toString('base64')}`],
    ['a script that says it is a PNG', `data:image/png;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`],
    ['a photo over 200 KB', png(160 * 1024)],
    ['a plain link', 'https://example.com/me.png'],
    ['an object', { $gt: '' }],
  ])('refuses %s', async (_, profileImage) => {
    const { as } = await makeUser();
    const res = await as.put('/api/auth/profile-photo').send({ profile_image: profileImage });
    expect(res.status).toBe(400);
  });
});
