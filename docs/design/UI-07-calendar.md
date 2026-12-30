# UI-07: Calendar

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05, UI-08 (the list of a day, and the counts of routine steps) |
| **Files** | `client/src/pages/Dashboard.jsx` and `Week.jsx`, `client/src/utils/dayItems.js` with tests, `client/src/hooks/useTodayItems.js`, new `client/src/components/course/DayPlan.jsx`, `client/src/api/tasks.js` and `analytics.js`, `client/src/App.css` |

## Problem

- The day preview says "9 planned" and shows 3, without "6 more". They are the first 3 of the day, so in the afternoon it shows things that are over.
- The same day has 10 items on Today and 9 here. A routine step without a time is not counted.
- Every day with a plan has the same dot, for 1 item and for 10.
- A big clock with seconds is the loudest thing on the page.

## Design

- **Day preview:** for today, show what is still open, next one first, then "6 more" as a link to Today. For other days show the whole plan.
- **Marks on the days:** one, two or three small dots for 1 to 2, 3 to 5, and 6 or more items. A past day with everything done gets the punched mark.
- **Counting:** Today and Calendar use the same function in `utils/dayItems.js`.
- Take the clock away. Today already shows the time on the route.

## What changed while building

- **Today, Week and Calendar count with the same function:** `joinDay` puts a day together, and `dayOf` counts it. Before, each page had its own way.
- **Today's list shows the next 4 open things.** What is over and not answered comes at the end. The line above says how many are done and how many are open.
- **A day to come also counts its routines,** as on Week. Their steps are made when the day comes.
- **Today is the yellow number and the chosen day has a border,** the same as on Week.
- **"Plan tomorrow" is gone.** Press tomorrow, then "Plan this day".

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| After "Next month" the page still showed the old day, with "Nothing planned yet" above a list of planned things | The chosen day goes along with the month: today, or the 1st |
| With more than 100 tasks in a month, its first days looked empty: the server sends 100 at a time, and the page never asked for the rest | `listAllTasks` asks for every page. Week uses it too |
| When ‹ and › were pressed fast, a slow answer for another month could win | Only the answer for the month on the screen is used |
| When a month could not be loaded, there was no way to try again | A "Try again" button |

**Careful:** the page asks for daily routines only for today. For a day that is over, that request would make its steps. See UI-08.

## Done when

- [x] Today and Calendar show the same number for the same day.
- [x] The preview of today never starts with something that is over while other items are open.
- [x] If items are left out, the page says how many.
- [x] The arrow keys still move between days, and each day is read out with its number.

## How to test

1. Plan a day with 9 items, one of them a routine step without a time. Compare Today and Calendar.
2. Do it again in the evening, when most slots are over.
