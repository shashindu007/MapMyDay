# BUG-007: Saving the day during a focus session leaves its slot open

| | |
|---|---|
| **Level** | 🟡 Medium |
| **Status** | Fixed in PR #47 |
| **Found** | 23 December 2026, while fixing BUG-004 |
| **Where** | `server/src/services/scheduleService.js` (`replaceDay`) |
| **Seen on** | Local server, through the API with a temporary test. Not tried in a browser. |

## Problem

Start a focus session on a slot, then change anything in that day's plan and save. When the session ends, its slot is **not** marked as done. Instead, the app adds a separate completed task with the same name. The work is then in the day twice, and the day's progress is wrong.

It happens even when the saved day is exactly the same as before.

## How to repeat it

1. Plan today with two slots, "Report" and "Lunch".
2. Start a focus session on "Report".
3. While it runs, choose **Plan today**, add a slot "Gym", and save.
4. Let the session finish.

**Expected:** Report is completed. The day shows 1 of 3 done.

**Actual:** Report is still open, there is an extra completed task "Report", and the day shows 1 of 4 done.

| What was saved during the session | Report slot | Extra task | Day |
|---|---|---|---|
| Nothing (works) | completed | none | 1 of 2 |
| A slot was added | pending | Report | 1 of 4 |
| The day, unchanged | pending | Report | 1 of 3 |
| Report was moved | pending | Report | 1 of 3 |
| Report was deleted | – | Report | 1 of 2, correct: the work is kept |

## Cause

The timer remembers the id its slot had at the start. `replaceDay` deletes all slots of the day and adds new ones, and each new slot gets a **new id**. The server then finds no slot with the old id, so it treats the slot as deleted and saves the work as a task.

## The same cause does two more things

- **Completion times change.** Saving a day sets `completed_at` of every completed slot to the time of the save. A slot completed on 20 December at 09:55 showed the time of the save afterwards. The Analytics chart "completed by hour" uses this time, so it can be wrong.
- **A second tab stops working.** After a save in one tab, changing a slot's status in another tab that still shows the old day answers "Slot not found" until that page is refreshed.

## Suggested fix

Let a slot keep its id when the day is saved. The editor already sends the id of every slot it keeps.

1. When a sent id belongs to a slot of the same user on the same day, use it again, and keep the slot's `completed_at` too unless its status changed.
2. Ignore every other id: unknown, sent twice, another day's, or **another user's**. Those slots get a new id, as now.

## Fix

- **Server** (`replaceDay`): a sent slot whose id is one of the user's own slots on that day stays that slot. It keeps its id, its creation time and, while its status is the same, its completion time. A field that is left out keeps its stored value. Any other id is ignored and the slot is new.
- **Security:** a sent id is only compared with the user's own slots of that day. It is never used to search the database.
- **Also found:** when a session ended while the editor was open, saving put the finished slot back to pending and lost its minutes, because the editor sent its old values. For slots that exist, the editor no longer sends the status and the focus minutes (`slotForSave` in `client/src/utils/dayItems.js`).

Extra tasks and completion times from before the fix are not repaired. Extra tasks can be deleted on the Tasks page.

Tests: the BUG-007 block in `server/tests/schedule.test.js`, and `client/src/utils/dayItems.test.js`.

## Done when

- [x] A focus session completes its slot after the day was saved, also when the slot was moved.
- [x] No extra task is created, unless the slot was really deleted.
- [x] A completed slot keeps its completion time when the day is saved.
- [x] A sent id can never touch another user's or another day's slot.
- [x] A server test covers all four.
