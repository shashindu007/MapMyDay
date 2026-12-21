# BUG-002: All live visitors share the same request limits

| | |
|---|---|
| **Level** | 🟠 High |
| **Status** | Open |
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

## Suggested fix

1. Measure how many machines are really in between on Render. Do not guess: too low keeps this bug, and too high lets people fake their address.
2. Set `trust proxy` to that number, from an environment setting if the local value must differ.

## Done when

- [ ] On the live server, one visitor always gets the same `pk` code, and it matches their public address.
- [ ] A made-up `X-Forwarded-For` header does not change the code.
- [ ] Two visitors on different networks have separate counters.
