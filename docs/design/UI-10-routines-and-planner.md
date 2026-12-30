# UI-10: Routines and the day planner

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Routines.jsx`, new `client/src/components/routines/` (`RoutineCard.jsx`, `RoutineLoop.jsx`, `RoutineForm.jsx`), `client/src/components/schedule/ScheduleEditor.jsx` and new `PlanRoute.jsx`, new `client/src/components/common/EditorDialog.jsx`, new `client/src/utils/planner.js` and `routines.js` with tests, `client/src/App.css` and `styles/base.css`. On the server new `utils/colors.js`, the three models with a colour, `routineController.js` |

## Problem

- A routine card shows only "Every day, 2 items". The steps can be seen only by editing it.
- New routines still get the old blue `#3B82F6`.
- The planner is a form of rows. It does not show gaps, or that two slots overlap, until saving.
- In the routine form on phones, the close mark is alone on its own line.

## Design

**Routines**

- Each routine is a small loop: its steps as checkpoints on a round route, with seven day marks (S M T W T F S).
- Choose the colour from the six chart colours, each with a name. New routines start with the first one. **Routines that exist keep their colour.**

**Day planner**

- Beside the rows (wide screens) or above them (phones), the day as a short route. It changes while the user types and shows free time.
- Two slots at the same time are marked at once with a word and a line, not only after Save.
- A new row starts where the last one ends.

## What changed while building

- **The planner shows the routine steps of a day to come.** They become slots only when the day is there, so their time looked free. A slot at the same time is only a note: the slot wins, and the step then stands on Today without a slot.
- **Planning today works the same from every page.** The routine steps of today are always there, not only after Today was open.
- **On phones the route is a strip to scale,** which stays in view while the rows scroll. A list would push the rows away.
- **"Items" are called "steps" everywhere,** as on Week.
- **At night a routine has the night value of its colour.** An older colour stays the same, and in the form it is called "Its colour now".
- **The form says that today keeps its steps.** A changed routine starts the next day. That was always so, but nothing said it.

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| **A plan could be lost.** When a day could not be loaded, the planner showed the rows of the day opened before. Save then wrote them over the wrong day | Rows are shown only when that day is loaded. Without them there is no Save, but a "Try again" |
| While a day was loading there was no Cancel. A phone has no Escape key, so the user had to wait | Cancel is always there |
| Escape or Cancel threw away a whole typed plan without asking | It asks first, but only if something was changed. In the routine form too |
| After "Add slot" the focus stayed on the button, and after Remove it was lost | It goes to the new title, or to the next Remove button |
| After a slot that ends at 23:59, a new row was 23:59 to 23:59 and could not be saved | It gets the first free half hour of the day |
| An end time that was cleared in a routine came back after Save, and a step with new times kept its old length | New times clear the old length, and the server always works it out from the times |
| Editing a routine deleted its first and last day (they can be set only through the API) | They are kept |

## Done when


- [x] The steps of a routine can be read without opening it.
- [x] No new routine or category gets the old blue.
- [x] Overlapping slots are shown before Save.
- [x] Everything in the planner still works with only the keyboard.
- [x] Client and server tests pass.

## How to test

1. Make a routine with 3 steps for Monday and Friday.
2. In the planner type two slots that overlap, then correct one.
3. Stop the server, open the planner for another day: no rows and no Save, only "Try again".
