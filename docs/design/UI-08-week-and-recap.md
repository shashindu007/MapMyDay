# UI-08: Week and the weekly recap

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-05, UI-07 (same way of counting) |
| **Files** | `client/src/pages/Week.jsx`, new `client/src/components/course/WeekRecap.jsx`, new `client/src/utils/recap.js` with tests |

## Problem

The day boxes look like buttons but do nothing. The page is one very long list, and all seven days are equally loud. Nothing tells the user where the week went.

## Design

**The week as seven legs.** The boxes become real buttons in one row, joined by the route line. Pressing one shows that day below. Today is open at the start. The other days are closed.

**The recap,** at the top. It covers last week until Tuesday, then this week so far:

- Time spent and focus time, as two numbers
- The best day, with its map in small
- One useful sentence, for example "You finished most on Wednesday". Only if there is enough data: at least 3 days with a plan

**Data:** `GET /analytics/weekly?date=...` already gives each day's planned, done, spent and focus numbers. No server change is needed.

**Words:** say what was done, not what was not. A free day is a "rest day".

## Done when

- [ ] Everything that looks like a button is one.
- [ ] The page fits on about two screens for a normal week.
- [ ] The recap is right for a week with no plan, one day, and seven days.
- [ ] No sentence blames the user.
- [ ] The rules in `recap.js` have tests.

## How to test

1. Compare the recap numbers with Insights for the same days.
2. Open the page with a new account.
