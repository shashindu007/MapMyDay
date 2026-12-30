# UI-09: Tasks, with later days

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | [BUG-008](../bugs/BUG-008-tasks-page-shows-only-today.md) |
| **Files** | `client/src/pages/Tasks.jsx`, `client/src/components/tasks/TaskCard.jsx`, `client/src/context/TaskContext.jsx`, `client/src/utils/taskGroups.js`, `server/src/controllers/taskController.js`, `server/src/routes/taskRoutes.js` |

## Problem

- The page shows only the last 7 days. A task saved for next Monday is not here; the app even tells the user so in a message.
- A refresh shows only today's tasks. That is BUG-008, and it must be fixed first.
- The filters are bigger than the list.

## Design

Three tabs with numbers:

| Tab | Shows | Order |
|---|---|---|
| **To do** (first) | Open tasks: late, today, later, without a day | Late first, then by date |
| **Done** | Done in the last 7 days | Newest first |
| **All** | Both, with the filters | By day |

- Search stays visible. Status and day move behind a **Filter** button, which shows how many filters are on.
- The checkpoint circle is the button to complete a task. Its name for screen readers is "Complete: Call the bank". Undo as on Today.
- Late tasks say "From Monday" in brown, not in red, with a button **Move to today**.

## What changed while building

- **One small server change.** "Done" must go by the day a task was finished, not the day it was planned for. If not, a late task would vanish the moment you complete it. The task list now accepts `completed_from` (a day in UTC).
- **Any open task can be completed.** The old page refused a task that had not started, or that was older than 24 hours. Late tasks are now in the list, so that rule had to go.
- **A new task can have no day.** Clear the day in the form. Without a day there is no time either.
- **Move to today** keeps the time only if it is still ahead. Undo brings back the old day and time.
- On a phone, Delete is a small picture beside the title, so it does not take a row of its own.

## Done when

- [x] A task for a later day is in To do right after it is saved.
- [x] A refresh shows the same list as before.
- [x] Completing with the circle works with mouse, finger and keyboard.
- [x] The message "it is not in the list" is gone from the code.
- [x] On a phone the first task is visible without scrolling.

## How to test

1. Add tasks for yesterday, today, next week, and without a day. Refresh. All four are there.
