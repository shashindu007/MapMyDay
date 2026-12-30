# server/tests/README.md

How to run the server tests, and what each test file covers.

Steps 5.7, 6.1 · Weeks 5, 6 · docs/FILE-STRUCTURE.md

## Run them

```
cd server
npm test
```

Use **PowerShell** or the normal VS Code terminal. From Git Bash, Vitest cannot read its settings.

You do **not** need the server running, and your MongoDB is **never** touched. Each test file starts a
throwaway MongoDB of its own, in a temporary folder on a random port, and deletes it at the end:

- On this Windows PC it uses the MongoDB you already installed (`C:\Program Files\MongoDB\Server`).
- Anywhere else (GitHub's CI in Step 6.6, a new PC) the first test run downloads MongoDB once, into
  `~/.cache/mongodb-binaries`. That run needs the internet and takes a few minutes.

`npm install` / `npm ci` never download MongoDB: `package.json` switches that off
(`config.mongodbMemoryServer.disablePostinstall`). The download waits until a test really needs it, so
installing stays quick, and the live server (which installs without test packages) never needs it.

A full run takes about a minute. To run one file: `npx vitest run tests/schedule.test.js`.

## The files

| File | What it proves |
|---|---|
| `auth.test.js` | Register and login. A wrong email and a wrong password get the same answer. The login guard refuses a token of the wrong type, with another secret, expired, unsigned, or older than the last password change. Change password, logout, profile, photo. |
| `ownership.test.js` | User B gets 404 on every one of user A's items (21 routes), sees none of A's data, and cannot use A's category. The owner always comes from the token. |
| `schedule.test.js` | Saving a whole day. **A bad save never erases the day** (13 kinds of bad save). Moving one slot, ranges, routines and slots staying in step. |
| `security.test.js` | The checklist in guide Part 7: body size, CORS, helmet, input rules, list limits, clean errors, the settings checked at start. |
| `limits.test.js` | The rate limits really count: 300 per 15 minutes on /api, 10 sign-ups per hour, 10 failed logins per 15 minutes. Behind several machines, each visitor still has their own counter. |
| `wallet.test.js` | Exact month totals in cents and budget states, category and budget rules, a focus session counted once even when sent three times at once. |
| `tasks.test.js` | The task lists the Tasks page asks for: open tasks of any day or no day, and finished tasks by the day they were finished. |
| `utils.test.js` | The small helpers that need no database: dates, times, overlaps, routine days, budget states, the photo check, statuses. |
| `helpers.js` | Not a test: the settings, the memory database, supertest and `makeUser()` that every file shares. |

## Good to know

- `NODE_ENV=test` switches the rate limits off, because the tests register dozens of users from one
  address. `limits.test.js` switches them back on. The live site runs with `NODE_ENV=production`.
- Big test data (150 tasks, 1,000 expenses) is written straight into the memory database, and only the
  last request goes through the API. This keeps the tests fast.
- A test is only useful if it fails when the rule breaks. Try it: in `src/middleware/auth.js`, change
  `if (!user || user.tokenVersion !== payload.tv)` to `if (!user)`, run `npm test`, and watch
  `auth.test.js` fail. Then change it back.
