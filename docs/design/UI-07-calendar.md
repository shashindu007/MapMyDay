# UI-07: Calendar

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Dashboard.jsx`, `client/src/utils/dayItems.js`, `client/src/App.css` |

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

## Done when

- [ ] Today and Calendar show the same number for the same day.
- [ ] The preview of today never starts with something that is over while other items are open.
- [ ] If items are left out, the page says how many.
- [ ] The arrow keys still move between days, and each day is read out with its number.

## How to test

1. Plan a day with 9 items, one of them a routine step without a time. Compare Today and Calendar.
2. Do it again in the evening, when most slots are over.
