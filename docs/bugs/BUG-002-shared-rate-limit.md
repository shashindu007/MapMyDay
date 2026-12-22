# BUG-002: All live visitors share the same request limits

| | |
|---|---|
| **Level** | 🟠 High |
| **Status** | Code ready, waiting for the live check |
| **QA date** | 18 December 2026 |
| **Where** | `server/src/app.js`, line 23 (`trust proxy`) |
| **Seen on** | Live server on Render only |

## Problem

The server limits how many requests one visitor can send. On Render it counts Render's own internal machines instead of each visitor, so different people share the same limits:

| Limit | Meant for one visitor | What can happen now |
|---|---|---|
| Failed logins | 10 in 15 minutes | Some people's wrong passwords block login for others |
| Sign-ups | 10 in 1 hour | New users are refused after other people's sign-ups |
| All API requests | 300 in 15 minutes | A few active users together get "Too many requests" |

It also weakens the protection against password guessing: requests from one person can be spread over several counters.

## How to repeat it

1. Send a few requests to `https://mapmyday-api.onrender.com/api/auth/me`.
2. Look at the `pk` value in the `ratelimit-policy` answer header. It is a short code made from the address the server counted.

**Expected:** the same code every time, made from the visitor's own address.

**Actual:** one visitor got two different codes. They match `10.25.31.190` and `10.28.62.37`, which are private addresses inside Render's network.

## Cause

`app.set('trust proxy', 1)` says there is one machine between the visitor and the server. Render has more than one, so the server reads the address of a machine in the middle.

Measured again on 22 December 2026: 8 requests from one PC used 3 counters, `10.29.146.174`, `10.24.196.205` and `10.30.252.94`.

## Suggested fix

1. Measure how many machines are really in between on Render. Do not guess: too low keeps this bug, and too high lets people fake their address.
2. Set `trust proxy` to that number, from an environment setting if the local value must differ.

## Fix

- The number is now a setting, `TRUST_PROXY` (`server/src/config/env.js`). It must be a whole number from 0 to 10, and is 1 when not set. The code alone does not change the live server: the setting on Render does.
- `server/scripts/check-trust-proxy.js` measures the live server and says too low, right or too high.
- Tests: "behind several machines" in `server/tests/limits.test.js`, and the settings in `server/tests/security.test.js`.

**To finish it on the live server:**

1. In Render → Environment, add `TRUST_PROXY` = `3` (the likely number, not yet confirmed). Render redeploys.
2. In `server/`, run `node scripts/check-trust-proxy.js https://mapmyday-api.onrender.com`. Change the setting until it says RIGHT.
3. Open `/api/auth/me` on phone data and check that its `pk` code differs from the PC's.

## Done when

- [ ] On the live server, one visitor always gets the same `pk` code, and it matches their public address.
- [ ] A made-up `X-Forwarded-For` header does not change the code.
- [ ] Two visitors on different networks have separate counters.
