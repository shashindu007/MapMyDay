# UI-16: Final check of every page

| | |
|---|---|
| **Status** | Open |
| **Do first** | All other tasks |
| **Files** | All pages |

## Why

Single tasks can each be right and still not fit together. This task looks at the whole app once more, as a new user would.

## Check

| Area | What |
|---|---|
| Browsers | Chrome, Firefox, Safari |
| Devices | One real Android phone and one real iPhone, if possible |
| Sizes | 360, 768 and 1440 px, and 200% zoom |
| Themes | Day and night |
| Keyboard | The whole walk below, without a mouse |
| Screen reader | Login, Today and the planner with NVDA (free) |
| Accessibility | axe on all 11 pages |
| Speed | Lighthouse on the built site, phone settings |
| Words | One name for one action. Compare with [THEME.md](THEME.md) |

## The walk

Register, plan a day, complete two items, undo one, run a focus session, add an expense, open Week and Insights, change to night, log out, log in again.

## With people

Give the app to 3 people who do not know it. Ask only: "Plan your day and finish one thing." Do not help. Write down where they stop.

## Done when

- [ ] No open High or Medium problem in [README.md](README.md).
- [ ] The walk works with only the keyboard.
- [ ] All 3 people finish without help.
- [ ] New problems have their own task or bug file.

## How to test

1. Follow the tables above and write the results in the README.
