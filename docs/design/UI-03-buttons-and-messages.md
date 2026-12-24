# UI-03: Buttons, inputs, dialogs, messages with Undo

| | |
|---|---|
| **Status** | Built on `feature/course-theme`, waiting for merge |
| **Do first** | UI-01 |
| **Files** | `client/src/components/common/Button.jsx`, `client/src/context/ToastContext.jsx`, `client/src/styles/base.css`, `client/src/components/schedule/ScheduleEditor.jsx`, `TaskCard.jsx`, `ExpenseList.jsx`, `Routines.jsx` |

## Problem

Delete was red on every card and louder than "Mark done". Messages could only be read, so a wrong press could not be taken back.

## Design

- A new `quiet` button for small or rare actions. Red is used only inside the confirm dialog.
- Buttons and inputs are 44 px high, which is easy to hit with a thumb.
- A message can hold one action: `pushToast('Completed', 'success', { label: 'Undo', onClick })`. It stays for 8 seconds, and waits while the pointer or the keyboard focus is on it.
- The spinner is a compass needle that looks for north.
- On phones the day planner uses two lines for each slot, so the time and the title both fit.

## Done when

- [x] No red button outside a dialog.
- [x] Undo can be reached with the keyboard.
- [x] With reduced motion on, nothing moves.
- [x] In the planner on a 360 px phone the whole time can be read.

## How to test

1. Delete a task: the card button is quiet, the button in the dialog is red.
2. Complete an item on Today and press Undo.
