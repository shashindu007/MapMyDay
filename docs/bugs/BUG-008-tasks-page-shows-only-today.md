# BUG-008: Opening the Tasks page directly shows only today's tasks

| | |
|---|---|
| **Level** | 🟠 High |
| **Status** | Open |
| **Found** | 24 December 2026, during the UI check |
| **Where** | `client/src/hooks/useTodayItems.js`, `client/src/pages/Tasks.jsx`, `client/src/context/TaskContext.jsx` |
| **Seen on** | Local server, Chrome, 5 of 5 tries |

## Problem

The Tasks page should show the last 7 days. After a refresh, or when the address is opened directly, it shows only the tasks of **today**. The older tasks are safe in the database, but the user thinks they are gone.

## How to repeat it

1. Add one task for today and one for yesterday.
2. Open Tasks from the menu. Both are listed.
3. Refresh the page.

**Expected:** 2 tasks. **Actual:** 1 task, only today's.

## Cause

All pages share one task list, in `TaskContext`. Two parts of the app fill it:

- The Tasks page asks for 7 days.
- The reminders run on every page. They use `useTodayItems`, which asks for **today only**.

On a refresh both ask at about the same time. The newest request wins, and that is the one for today.

From the code, the same can happen when the user comes back to the tab, because the reminders load again then. This was not tested.

## Suggested fix

Give today's tasks their own place, so the two never overwrite each other.

1. In `TaskContext`, keep today's tasks and the list of the Tasks page apart.
2. A change (complete, reopen, delete) must update a task in both places.

Do not only change the order of the requests. Then the reminders could miss today's tasks.

## Done when

- [ ] After a refresh, Tasks shows all 7 days.
- [ ] It still does after leaving the tab and coming back.
- [ ] Completing a task on Tasks also shows on Today, and the other way round.
- [ ] Reminders still work on every page.
- [ ] A client test covers the two lists.
