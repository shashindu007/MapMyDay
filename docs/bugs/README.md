# MapMyDay: QA report and bug list

| | |
|---|---|
| **QA date** | 18 December 2026 |
| **Version tested** | `main` at commit `99b2879` (PR #42) |
| **Tested on** | Windows 11, Node 24.14, Chrome, local MongoDB, and a few harmless requests to the live API on Render |
| **Result** | ❌ Not ready for real users. Fix BUG-001 and BUG-002 first. |

## Bugs

| Bug | Level | Problem | Status |
|---|---|---|---|
| [BUG-001](BUG-001-server-freeze.md) | 🔴 Critical | One analytics request with the date `9999-12-31` freezes the whole server | Fixed in PR #43 |
| [BUG-002](BUG-002-shared-rate-limit.md) | 🟠 High | On the live server, all visitors share the same request limits | Code ready, waiting for the live check |
| [BUG-003](BUG-003-deleted-routine-slot-returns.md) | 🟡 Medium | A deleted routine slot comes back when the day is opened again | Fixed in PR #45 |
| [BUG-004](BUG-004-mixed-day-saves.md) | 🟡 Medium | Two different saves of one day at the same moment get mixed | Fixed in PR #46 |
| [BUG-005](BUG-005-package-updates.md) | 🟢 Low | Some npm packages have security warnings | Fixed in PR #48 |
| [BUG-006](BUG-006-unclear-double-save-message.md) | 🟢 Low | A double save can show the unclear message "This already exists" | Fixed in PR #46 |
| [BUG-007](BUG-007-slots-lose-their-id.md) | 🟡 Medium | Saving the day during a focus session leaves its slot open and adds an extra task (found 23 December 2026) | Fixed in PR #47 |
| [BUG-008](BUG-008-tasks-page-shows-only-today.md) | 🟠 High | Opening or refreshing the Tasks page shows only today's tasks (found 24 December 2026) | Fixed, waiting for merge |

When a bug is fixed, change its status to `Fixed` here and in its own file, and add the pull request number.

**Levels:** Critical = the app stops or data is at risk for everyone. High = fix before sharing the site. Medium = wrong result, but only in some situations. Low = small, or only affects development.

## What was tested

| Area | Result |
|---|---|
| Automated tests | ✅ 294 of 294 (189 server, 105 client) |
| Client build and lint | ✅ Builds, no lint errors (warnings only) |
| All 63 API routes | ✅ 320 of 320 checks, after leaving out the dates from BUG-001 |
| Login needed, other users' data hidden, bad ids and broken JSON refused | ✅ Part of the checks above |
| Wallet, calendar, settings, focus timer, charts, reminders | ✅ |
| Keyboard use and accessibility, all 11 pages, desktop and 360 px phone size | ✅ No problems found |
| Built site with its security headers | ✅ 26 of 26 |
| Live API: health, login check, validation, HTTPS | ✅ |

Each bug file says how to repeat the problem. The local database was the same before and after the test.

## Not tested

- The live website and the full live system: Step 6.4 (Cloudflare Pages) is not done yet.
- Safari, Firefox and real phones. Only Chrome was used.
- Many users at the same time.

## Planned features not built yet

These are not bugs. They are on the plan.

| Feature | Where in the plan |
|---|---|
| "Waking the server" message when Render's free server has been asleep | Step 6.5, guide 8.6 |
| Snooze for reminders | Week 6 buffer, guide 2.11 |

## Suggested order

1. BUG-001 and BUG-002, each with a test.
2. BUG-003 to BUG-006.
3. Continue with Step 6.4, then test the live system.
