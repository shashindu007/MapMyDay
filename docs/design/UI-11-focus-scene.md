# UI-11: Full-screen focus scene

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05 |
| **Files** | new `client/src/components/focus/FocusScene.jsx` and `SaveLine.jsx`, `client/src/components/focus/FocusPanel.jsx`, `client/src/context/FocusContext.jsx`, `client/src/hooks/useFocusEngine.js`, `client/src/utils/focusTimer.js` with new tests, `client/src/pages/Today.jsx`, `client/src/App.jsx`, `client/src/components/common/AppShell.jsx`, `client/src/styles/course.css` |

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

## What changed while building

- **It is a page, `/focus`, not a dialog.** So the Back button of a phone leaves it, a refresh stays on it, and error messages are not covered.
- **25 minutes are offered only if the slot itself is at least 25 minutes long.** If not, 5 minutes of stretching would become 25.
- **A session under a minute gets no punch,** because it is not saved and completes nothing.
- **A break is a timer of its own kind.** It is never saved, so it changes no numbers in Insights.
- **No button for the browser's full-screen mode.** Three buttons are calmer, and the page already fills the window.
- **Discard is only on Today.** It throws work away, so it is not one press away while you work.

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| When Today stayed open, the Minutes box kept its first number: 55 minutes, with 15 left | The number follows the clock and the slot, until the user types one |
| After a finished session, "Focus on this" was gone until "Start another" was pressed | A finished timer does not block the next one: it is already saved |
| When the time was up in a hidden tab, nothing told the user | A browser notification, if the user has switched them on in Settings |
| On a phone, a running timer made the page too wide and covered the bell | The badge shows only the time, and the logo stands without the name |
| The rules of the timer had no tests | `client/src/utils/focusTimer.test.js` |

## Done when

- [x] A refresh in the middle keeps the right time.
- [x] Escape leaves the screen and the timer goes on.
- [x] A screen reader does not read the time every second. It is told at the start, at half time and at the end.
- [x] With reduced motion on there is a normal progress bar and no runner.
- [x] A session that runs to its natural end is saved once, and its item is completed.

## How to test

1. Run a real session of 1 minute to the end, without touching anything.
2. Run one more, put the computer to sleep, and wake it up.

Tested in Chrome on 30 December 2026, with a frozen page in place of a sleeping computer. Not tested yet: a real screen reader, real phones, Firefox and Safari.
