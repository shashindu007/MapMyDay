// MapMyDay · server/tests/helpers.js
// Shared by every test file: test settings, a throwaway MongoDB in memory, supertest, and makeUser().
// Steps 5.7, 6.1 · Weeks 5, 6 · docs/FILE-STRUCTURE.md

import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { MongoMemoryServer } from 'mongodb-memory-server';
import supertest from 'supertest';

// ---------- 1. Settings, BEFORE any file from src/ is loaded ----------
// config/env.js reads these once, when app.js first loads it. dotenv never overwrites a value that
// is already set, so server/.env cannot change them. That matters for MONGODB_URI above all: it
// points at a port where nothing runs, so even a mistake can never reach your real database.
// (GitHub's CI in Step 6.6 has no .env file at all: these are all it needs.)
process.env.NODE_ENV = 'test'; // switches the rate limits off (see middleware/rateLimit.js)
process.env.JWT_SECRET = randomBytes(48).toString('hex'); // a new secret for every test file
process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/never-used-by-tests';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.TRUST_PROXY = ''; // empty: the default (1), whatever server/.env says

// The server code is CommonJS (require). Loading it with Node's own require means the app and the
// tests share ONE copy of each model and of mongoose, so the tests see the app's database.
const require = createRequire(import.meta.url);
export const mongoose = require('mongoose');
export const app = require('../src/app');
export const env = require('../src/config/env');
export const model = (name) => require(`../src/models/${name}`);
// Any other server file or package, by a path from this folder: load('../src/utils/dates'), load('jsonwebtoken').
export const load = (path) => require(path);

// ---------- 2. The database: a real MongoDB, but in memory, made for this test file only ----------
let memory;

// Which mongod program the memory server starts. It always starts a NEW, empty database of its own,
// on a random port, in a temporary folder: never your real one, whichever program it uses.
//   - MONGOMS_SYSTEM_BINARY set: that program (mongodb-memory-server reads this itself).
//   - Windows with MongoDB Community Server installed: that program, the newest version. The
//     Windows download is about 800 MB, and the program is already on this PC.
//   - Otherwise (GitHub's Linux CI in Step 6.6, a new PC): mongodb-memory-server downloads its own
//     copy on the first test run and keeps it in ~/.cache/mongodb-binaries (it needs the internet
//     that first time). npm install never downloads it: package.json switches that off (Step 6.1).
const installedMongod = () => {
  if (process.env.MONGOMS_SYSTEM_BINARY || process.platform !== 'win32') return undefined;
  const root = 'C:\\Program Files\\MongoDB\\Server';
  if (!existsSync(root)) return undefined;
  const newest = readdirSync(root)
    .filter((version) => existsSync(`${root}\\${version}\\bin\\mongod.exe`))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .at(-1);
  return newest && `${root}\\${newest}\\bin\\mongod.exe`;
};

// 'db version v9.0.2' -> '9.0.2'. Telling the memory server the real version stops its
// "Possible version conflict" warning.
const versionOf = (mongod) => /db version v(\S+)/.exec(spawnSync(mongod, ['--version'], { encoding: 'utf8' }).stdout)?.[1];

// Call in beforeAll.
export const startDb = async () => {
  const systemBinary = installedMongod();
  memory = await MongoMemoryServer.create({
    ...(systemBinary && { binary: { systemBinary, version: versionOf(systemBinary) } }),
    // Every test file starts its own mongod at the same moment; on Windows that can take more than
    // the 10 s the memory server waits by default.
    instance: { launchTimeout: 60_000 },
  });
  await mongoose.connect(memory.getUri('mapmyday-test'));
  // Safety net: stop at once if mongoose is connected anywhere but the memory server.
  if (mongoose.connection.port !== memory.instanceInfo.port) {
    throw new Error(`Tests must use the in-memory database, not port ${mongoose.connection.port}`);
  }
  // Build the unique indexes now: several tests depend on the database refusing a duplicate.
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
};

// Call in afterAll. The memory server and all its data disappear.
export const stopDb = async () => {
  await mongoose.disconnect();
  await memory?.stop();
};

// Empty every collection (keeps the indexes). For tests that need a clean start.
export const clearDb = () => Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));

// ---------- 3. Requests ----------
// supertest sends real HTTP requests to the app without opening a port.
export const api = () => supertest(app);

const PASSWORD = 'Password123!';
let count = 0;

// Registers a new user through the real route. Returns { token, user, email, password, as }.
// as.get('/api/tasks') is a request with this user's token already set.
export const makeUser = async (name = 'Test User', extra = {}) => {
  count += 1;
  const email = `user${count}-${Date.now()}@example.com`;
  const res = await api().post('/api/auth/register').send({ name, email, password: PASSWORD, ...extra });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  const { token, user } = res.body.data;
  const as = asToken(token);
  return { token, user, email, password: PASSWORD, as };
};

// Requests with any token, also one made by hand in a test: asToken(t).get('/api/auth/me').
export function asToken(token) {
  const send = (method) => (path) => api()[method](path).set('Authorization', `Bearer ${token}`);
  return Object.fromEntries(['get', 'post', 'put', 'patch', 'delete'].map((m) => [m, send(m)]));
}

// No answer may ever show a stack trace or Mongoose's or MongoDB's own words (guide Part 7).
export const RAW_ERROR_TEXT = /at \S+ \(\S+:\d+:\d+\)|Cast to|for model|MongoServerError|E11000|ValidationError|`/;
