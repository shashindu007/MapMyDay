# BUG-006: A double save can show "This already exists"

| | |
|---|---|
| **Level** | 🟢 Low |
| **Status** | Fixed in PR #46 |
| **QA date** | 18 December 2026 |
| **Where** | `server/src/middleware/errorHandler.js`, line 23 (`duplicateError`) |
| **Seen on** | Local server, through the API |

## Problem

If the same day is saved twice at the same moment, one save can fail with "This already exists". The day itself is saved correctly, but the message does not say what exists or what to do.

## How to repeat it

Send the same `PUT /api/schedules/:date` request twice at the same time.

**Expected:** both saves work, or the message is clear.

**Actual:** one save can answer 400 with "This already exists". The day was correct in 25 of 25 tries.

## Cause

Both saves add the same slots, and the database refuses the second set. The error handler has a clear message for this, "Another slot already starts at this time", but it probably cannot find the field name in this kind of error, because several slots are added at once.

## Suggested fix

Fix [BUG-004](BUG-004-mixed-day-saves.md) first. When only one save runs at a time, this error should no longer happen. Then check that the message is also clear for any other way to reach it.

## Fix

The queue from [BUG-004](BUG-004-mixed-day-saves.md) runs the two saves one after the other, so both work. The error handler also knows this kind of error now: it reads the field from the index name and answers "Another slot already starts at this time".

## Done when

- [x] Saving the same day twice at once gives two successful answers.
- [x] No schedule error shows "This already exists".
