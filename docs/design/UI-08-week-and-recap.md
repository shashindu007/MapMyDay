# UI-08: Week and the weekly recap

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05, UI-12 (the small map, and the counts of routine steps) |
| **Files** | `client/src/pages/Week.jsx`, new `WeekRecap.jsx` and `WeekLegs.jsx` in `client/src/components/course/`, `Checkpoint.jsx`, `Stamp.jsx`, new `client/src/utils/recap.js` with tests, `client/src/utils/dates.js`, `client/src/styles/course.css` |

## Problem

The day boxes look like buttons but do nothing. The page is one very long list, and all seven days are equally loud. Nothing tells the user where the week went.

## Design

**The week as seven legs.** The boxes become real buttons in one row, joined by the route line. Pressing one shows that day below. Today is open at the start. The other days are closed.

**The recap,** at the top. It covers last week until Tuesday, then this week so far:

- Time spent and focus time, as two numbers
- The best day, with its map in small
- One useful sentence, for example "You finished everything on 3 days: Monday, Wednesday and Friday". Only if there is enough data: at least 3 days with a plan

**Data:** `GET /analytics/weekly?date=...` already gives each day's planned, done, spent and focus numbers. No server change is needed.

**Which sentence:** the first of these that is true.

| Sentence | When |
|---|---|
| Shorter plans worked well: you finished more of your plan on days with up to 3 things | At least 2 shorter and 2 longer days, and the share done differs by 25 points or more. Today is left out, because it is not over |
| You finished everything on every day with a plan / on 3 days: ... | At least 2 full days |
| You finished something on 4 days | At least 2 days with something done |

**Words:** say what was done, not what was not. A free day is a "rest day".

## What changed while building

- **"You finished most on Wednesday" is not used.** The best day stands beside the sentence and says the same. The sentence should add something, best of all something that helps to plan the next week.
- **"Until Tuesday" means Sunday, Monday and Tuesday.** If last week has nothing to tell, this week so far is shown.
- **One day is open at a time,** so the page stays short: 1.5 screens on a laptop (it was 2.5) and 2.6 on a small phone (it was 3.9), for a week with a full day today.
- **The best day shows only its map, without the paper edge of a stamp.** A stamp is for a day with everything done.
- **A day to come has "Plan this day",** as on the Calendar. Today has a link to the Today page.
- **The stamp book is now at the end of the page.**
- **A number of 0 is left out of the recap.**

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| The same day was "2 of 10" on Today and "2/9" here: a routine step without a time was not counted | Today's steps are in the list. For the days before, their number is known from the statistics, and the list says "2 routine steps without a time" |
| The routines of the coming days were in the list, but not in the numbers | They are counted |
| Tasks without a time stood before 07:00 | They stand at the end |
| Rows said "pending", a word of the database | Done, Missed, Skipped, or Open for a day that is over. Nothing for what is still to come |

**Careful:** `GET /routines/daily/:date` *makes* the routine steps of that day. This page asks for it only for today. For a day that is over, it would turn a rest day into a day with a plan and nothing done, and that can end a streak.

## Done when

- [x] Everything that looks like a button is one.
- [x] The page fits on about two screens for a normal week.
- [x] The recap is right for a week with no plan, one day, and seven days.
- [x] No sentence blames the user.
- [x] The rules in `recap.js` have tests.

## How to test

1. Compare the recap numbers with Insights for the same days.
2. Open the page with a new account.
