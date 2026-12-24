# UI-10: Routines and the day planner

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Routines.jsx`, `client/src/components/schedule/ScheduleEditor.jsx`, `client/src/styles/base.css`, and on the server `Category.js`, `RoutineInstance.js`, `RoutineTemplate.js` |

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

## Done when

- [ ] The steps of a routine can be read without opening it.
- [ ] No new routine or category gets the old blue.
- [ ] Overlapping slots are shown before Save.
- [ ] Everything in the planner still works with only the keyboard.
- [ ] Client and server tests pass.

## How to test

1. Make a routine with 3 steps for Monday and Friday.
2. In the planner type two slots that overlap, then correct one.
