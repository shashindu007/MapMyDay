# BUG-003: A deleted routine slot comes back

| | |
|---|---|
| **Level** | 🟡 Medium |
| **Status** | Open |
| **QA date** | 18 December 2026 |
| **Where** | `server/src/services/routineService.js`, lines 60 to 62 (`placeItemsInSchedule`) |
| **Seen on** | Local server, through the API |

## Problem

If you delete a slot that came from a routine, it is created again the next time the day's routines are loaded. The same happens if you save the day with no slots. You cannot remove a routine item from just one day's schedule.

## How to repeat it

1. Create a daily routine with a timed item, for example "Walk", 06:00 to 07:00.
2. Load a day with `GET /api/routines/daily/:date`. The slot appears in that day's schedule.
3. Delete the slot with `DELETE /api/schedules/tasks/:id`.
4. Load the same day again.

**Expected:** the slot stays deleted for that day.

**Actual:** the slot is back.

## Cause

When an item's slot is gone, the code clears the old link so the item can be placed again. It cannot tell the difference between "the user deleted it" and "it was never placed".

## Suggested fix

First decide what should happen. The suggestion: a deleted slot stays deleted for that day, and the routine item stays in the day's routine list.

To do that, remember on the routine item that its slot was already placed once, and do not place it a second time.

## Done when

- [ ] A deleted routine slot stays deleted after the day is loaded again.
- [ ] Saving an empty day keeps it empty.
- [ ] The routine still appears normally on other days.
- [ ] A server test covers the first two.
