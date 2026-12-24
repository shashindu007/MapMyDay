# UI-09: Tasks, with later days

| | |
|---|---|
| **Status** | Open |
| **Do first** | [BUG-008](../bugs/BUG-008-tasks-page-shows-only-today.md) |
| **Files** | `client/src/pages/Tasks.jsx`, `client/src/components/tasks/TaskCard.jsx`, `client/src/context/TaskContext.jsx` |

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

The server already accepts `date_from` and `date_to`, so later days need no server change. Check first how it returns tasks without a day.

## Done when

- [ ] A task for a later day is in To do right after it is saved.
- [ ] A refresh shows the same list as before.
- [ ] Completing with the circle works with mouse, finger and keyboard.
- [ ] The message "it is not in the list" is gone from the code.
- [ ] On a phone the first task is visible without scrolling.

## How to test

1. Add tasks for yesterday, today, next week, and without a day. Refresh. All four are there.
