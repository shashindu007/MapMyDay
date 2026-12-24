# UI-05: Today as a course, with the punch card

| | |
|---|---|
| **Status** | Built on `feature/course-theme`, waiting for merge |
| **Do first** | UI-04 |
| **Files** | `client/src/pages/Today.jsx`, `client/src/components/course/`, `client/src/utils/course.js`, `client/src/utils/contours.js`, `client/src/styles/course.css`, `client/src/components/focus/FocusPanel.jsx` |

## Problem

Today was seven equal cards with seven equal blue buttons, under a big focus form. The user had to read everything to find out what to do now. Finishing something gave only a short message.

## Design

From top to bottom:

1. **Now** (yellow): what is on now, how long it still takes, Complete, Didn't do it, and **Focus on this**, which starts the timer with one press. If nothing is on now, it shows what is next.
2. **Today's card:** one box for each item. A finished item is punched, each with its own pattern. When all are done, the card gets a stamp.
3. **Your route:** the day as a line from start to finish, with checkpoints in time order. "You are here" moves with the clock. The map lines are drawn from the date, so every day looks different.
4. **Any time**, **Focus** and **Spent today**.

The data rules did not change. `utils/dayItems.js` still decides what is done, missed or open; `utils/course.js` only decides how to draw it.

## Done when

- [x] The user sees what to do now without scrolling, also on a phone.
- [x] Completing punches the card and offers Undo.
- [x] The state of a checkpoint can be seen without colour.
- [x] The same date always has the same map.
- [x] A screen reader hears the new count after Complete.
- [x] An empty day and a day with 16 items both look right.

## How to test

1. Plan a slot for this hour and one for later. Complete the first, press Undo, complete it again.
2. Reload: the punches are still there.
3. Run `npm test` in `client` (`course.test.js`).
