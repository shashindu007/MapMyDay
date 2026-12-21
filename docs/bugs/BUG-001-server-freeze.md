# BUG-001: One analytics request freezes the whole server

| | |
|---|---|
| **Level** | 🔴 Critical |
| **Status** | Fixed (branch `fix/bug-001-server-freeze`) |
| **QA date** | 18 December 2026 |
| **Where** | `server/src/services/statsService.js`, line 133 (`fillDays`) |
| **Seen on** | Local server. The live server runs the same code, but it was not tested there, because the test would stop it. |

## Problem

A logged-in user can stop the server for everyone with one request. The app's own pages do not send this date, but anyone can register and send it by hand.

## How to repeat it

Only do this on your own PC.

1. Start the server and log in to get a token.
2. Send one of these requests with the token:
   - `GET /api/analytics/daily/9999-12-31`
   - `GET /api/analytics/monthly?month=9999-12`
3. Open `/health`.

**Expected:** a normal answer, or a 400 error for the date.

**Actual:** the request never ends, and `/health` does not answer either. The server must be restarted.

A related request, `GET /api/analytics/weekly?date=9999-12-31`, answers `500 Server error` instead of a 400.

## Cause

`fillDays` adds one day at a time until it passes the last date, and it compares dates as text:

```js
for (let date = from; date <= to; date = addDays(date, 1)) ...
```

The day after `9999-12-31` is written as `+010000-01`. As text, `+` sorts before `9`, so the loop never sees that it has passed the end. Node runs on one thread, so the endless loop blocks every other user.

## Suggested fix

1. Accept only sensible years, for example 2000 to 2100, in `isRealDate` and `monthRange` (`server/src/utils/dates.js`) and in the month rule in `analyticsRoutes.js`.
2. Give the loop in `fillDays` a maximum number of days, as a second protection.

Before changing `isRealDate`, check that no saved data uses a date outside the new range.

## Done when

- [x] All three requests above answer 400 quickly.
- [x] `/health` still answers afterwards.
- [x] A server test covers these dates.

## Fix

Three guards, so one missed check can never freeze the server again:

1. **The loop cannot run forever.** `fillDays` counts the days with numbers first (`daysBetween`), then makes exactly that many rows, at most 366. It no longer compares dates as text.
2. **`addDays` fails loudly.** Past year 9999 it throws a `RangeError` instead of returning `'+010000-01'`.
3. **Far years are refused at the door.** `isRealDate` and the new `isRealMonth` (`server/src/utils/dates.js`) accept only the years 2000 to 2100. Every route and model uses them, wallet periods included. The messages say so: "…between 2000 and 2100".

`checkRange` in `statsService.js` checks our own code, not user input, so it accepts any 4-digit year. That keeps `weekly?date=2100-12-31` working: its week ends on 2101-01-01.

Tests: `server/tests/analytics.test.js` (new) and the "far years (BUG-001)" block in `server/tests/utils.test.js`.

**Before merging:** check that no saved date on Atlas is outside 2000–2100. Every save validates the whole record, so a record like that could no longer be edited.
