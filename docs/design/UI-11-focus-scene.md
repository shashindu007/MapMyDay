# UI-11: Full-screen focus scene

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-05 |
| **Files** | new `client/src/components/focus/FocusScene.jsx`, `client/src/context/FocusContext.jsx`, `client/src/components/focus/FocusPanel.jsx`, `client/src/styles/course.css` |

## Problem

While the timer runs, it is a small box between other boxes. Everything else on the page still asks for attention. The end of a session is only a message.

## Design

**One leg of the course, on the whole screen.**

- The route goes from "Start" to the checkpoint. A small runner stands on it at the right place for the time that is gone. It moves once a second, slowly.
- Big time in the middle, the name of the item above it, and only three buttons: **Pause**, **Finish now**, **Leave this screen**.
- Colours of water, so focus time looks the same here, on Today and in the charts.
- Leaving the screen does **not** stop the timer. The badge stays on every page, as now.
- **At the end:** the runner arrives, the checkpoint is punched, and the page says "25 minutes on Write project report". Then: **Take a break** (5 minutes) or **Back to Today**.
- **Better start value:** if fewer than 10 minutes are left in the slot, offer 25 instead, and say why.

The timer itself is ready in `useFocusEngine.js`. This task only draws it. Use the browser's full-screen mode only if the user presses a button for it.

## Done when

- [ ] A refresh in the middle keeps the right time.
- [ ] Escape leaves the screen and the timer goes on.
- [ ] A screen reader does not read the time every second. It is told at the start, at half time and at the end.
- [ ] With reduced motion on there is a normal progress bar and no runner.
- [ ] A session that runs to its natural end is saved once, and its item is completed.

## How to test

1. Run a real session of 1 minute to the end, without touching anything.
2. Run one more, put the computer to sleep, and wake it up.
