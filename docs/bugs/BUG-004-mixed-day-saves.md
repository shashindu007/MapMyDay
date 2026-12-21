# BUG-004: Two saves of one day at the same moment get mixed

| | |
|---|---|
| **Level** | 🟡 Medium |
| **Status** | Open |
| **QA date** | 18 December 2026 |
| **Where** | `server/src/services/scheduleService.js`, lines 92 to 94 (`replaceDay`) |
| **Seen on** | Local server, through the API |

## Problem

If two different versions of the same day are saved at the same moment, for example from two tabs or from a phone and a PC, the day ends up with slots from both. The slots can overlap, which the app never allows otherwise. Both saves say they worked.

## How to repeat it

Send these two requests at the same time, for the same date:

- `PUT /api/schedules/:date` with a slot from 09:00 to 10:00
- `PUT /api/schedules/:date` with a slot from 09:30 to 10:30

**Expected:** the day holds one complete version.

**Actual:** the day holds both slots, and they overlap. This happened in 25 of 25 tries.

## Cause

A save has two steps: delete the old day, then add the new slots. When two saves run together, both delete first and then both add. The database only refuses two slots with the same start time, so different start times get through.

## Suggested fix

Let only one save per user and day run at a time. Two options:

- **A queue inside the server.** Simple, and works with MongoDB on your PC. It is enough while there is only one server, as on Render's free plan.
- **A database transaction.** Stronger, but both saves must also change one shared record, or they can still mix. Atlas supports transactions. A normal single MongoDB on a PC does not.

## Done when

- [ ] Two different saves at the same moment always leave one complete version.
- [ ] No day can hold overlapping slots after two saves.
- [ ] A server test sends both saves together.
