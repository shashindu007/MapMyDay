# BUG-005: Some npm packages have security warnings

| | |
|---|---|
| **Level** | 🟢 Low |
| **Status** | Fixed in PR #48 |
| **QA date** | 18 December 2026 |
| **Where** | `client/package.json`, `server/package.json` and their lock files |
| **Seen with** | `npm audit` |

## Problem

npm reports known security problems in these packages. npm calls some of them critical, but the risk for this app is low, because most are only used during development.

| Package | Where it is used | npm level | Used on the live site? | Fix |
|---|---|---|---|---|
| `vite` 8.3.6 | Client development and build | Critical | No | Update to 8.3.7 |
| `mongodb` 7.5.0, inside `mongodb-memory-server` 11.4.0 | Server tests | Critical | No | Update `mongodb-memory-server` to 12.0.0 (major version) |
| `semver` 7.8.5, inside `jsonwebtoken` | Server | Moderate | **Yes** | `npm audit fix` |
| `minimatch`, inside `nodemon` | Server development | Moderate | No | Wait for a new `nodemon`. npm suggests going back to 3.1.11 |

The Vite problem only matters if the development server is opened to the network, for example with `npm run dev -- --host`. Do not do that before updating.

The live server's own MongoDB driver (7.9.1, inside `mongoose`) is not affected.

## How to repeat it

Run `npm audit` in `client` and in `server`. Use `npm audit --omit=dev` to see only what the live site uses.

## Suggested fix

1. Client: run `npm audit fix`.
2. Server: run `npm audit fix`, without `--force`.
3. Update `mongodb-memory-server` on its own, and run all server tests after it.

## Fix

On 23 December 2026, `npm audit` reported 0 problems in both folders after these changes:

| Package | Before | After |
|---|---|---|
| `semver` (live server) | 7.8.5 | 7.8.6 |
| `vite` | 8.3.6 | 8.4.5 |
| `mongodb-memory-server` | 11.4.0 | 12.1.0 |
| `nodemon` | 3.1.14 | removed |

`nodemon` had no fixed version, and Node can now do the same job: `npm run dev` uses `node --watch`. The command you type stays the same.

New problems will appear over time. Run `npm audit --omit=dev` in both folders once a month and before each release. Do not use `npm audit fix --force`: it can install major versions or go back to old ones.

## Done when

- [x] `npm audit --omit=dev` reports 0 problems in both folders.
- [x] `npm audit` in `client` reports 0 problems.
- [x] All tests and the client build still pass.
