# UI-12: Kind streaks and stamps

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05 |
| **Files** | new `client/src/utils/streak.js` with tests, new `client/src/hooks/useStreak.js`, new `Stamp.jsx`, `StampBook.jsx` and `StreakLine.jsx` in `client/src/components/course/`, `PunchCard.jsx`, `client/src/pages/Today.jsx`, `Week.jsx` and `Settings.jsx`, `client/src/styles/course.css`, `server/src/services/statsService.js` with tests |

## Problem

Nothing remembers yesterday. The punch card starts empty each morning, so a good week leaves no trace.

## Design

**The streak: "12 days on course".** One line under Today's card.

| Kind of day | What it does |
|---|---|
| At least one item done, or a focus session | Counts 1 |
| Nothing planned | Rest day: does not count and does not break it |
| Planned, but nothing done | One in 7 days is forgiven. A second one ends the streak |
| Today | Counts when something is done. It can never break the streak, because it is not over |

**Stamps.** A day with everything done gets a stamp with the small map of that date. The stamp book shows the last 12 weeks. Every stamp is different, because every date has its own map.

**Kind words**

- When a streak ends, the page shows the best streak and the start of a new one. It never says "lost".
- No reminder like "Do not lose your streak!".
- A switch in Settings turns the streak off.

**Data:** `GET /analytics/trends?days=365` gives one row for each day with `total`, `completed` and `focus_sessions`. A streak longer than the data shows as "365+". The switch is kept in this browser.

## What changed while building

- **A small server change was needed.** The statistics leave out routine steps without a time, but Today shows them. A user who only waters the plants every day would have had no streak. Each day now also has `routine_total` and `routine_completed`. The old numbers are the same, so Insights and Week did not change.
- **The stamp book is on Week, and shows only stamps that were earned.** Empty places would show what is missing. The newest 14 are shown first, then "Show all".
- **One switch for both.** It hides the streak and the stamp book. When it is off, the app does not ask the server for the days either.
- **When the days cannot be loaded, the streak is left out** without an error. Everything else on the page still works.
- **A routine makes its steps when a day is opened.** So a day on which the app was not opened, and nothing else was planned, is a rest day.

## Done when

- [x] The rules are one pure function with a test for each row of the table.
- [x] A new user sees a friendly start, not "0 days".
- [x] The streak changes right after Complete and Undo.
- [x] Days are counted in the timezone of the user.
- [x] The switch in Settings hides it everywhere.

## How to test

1. Use an account with a free day and one missed day in the last week. The streak goes on.
2. Add a second missed day. The page shows the best streak and a new start.
