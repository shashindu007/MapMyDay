# UI-16: Final check of every page

| | |
|---|---|
| **Status** | Built, waiting for merge. The checks with real phones, NVDA and 3 people are still open |
| **Do first** | All other tasks |
| **Files** | All pages. New `client/src/utils/intl.js` with tests, and `client/public/robots.txt` |

## Why

Single tasks can each be right and still not fit together. This task looks at the whole app once more, as a new user would.

## Check

| Area | What | Done |
|---|---|---|
| Browsers | Chrome, Firefox, Safari | Chrome and Firefox: yes. Safari: only its engine (WebKit) on Windows |
| Devices | One real Android phone and one real iPhone, if possible | **Open** |
| Sizes | 360, 768 and 1440 px, and 200% zoom | Yes, and 400% zoom, a phone held sideways, and text twice as big |
| Themes | Day and night | Yes, and the high contrast setting of Windows |
| Keyboard | The whole walk below, without a mouse | Yes |
| Screen reader | Login, Today and the planner with NVDA (free) | **Open.** Only the names and the order that a screen reader gets were read |
| Accessibility | axe on all 11 pages | Yes |
| Speed | Lighthouse on the built site, phone settings | Yes, but the speed points of this PC say little. See the README |
| Words | One name for one action. Compare with [THEME.md](THEME.md) | Yes |

The results are in [README.md](README.md#the-final-check-ui-16).

## The walk

Register, plan a day, complete two items, undo one, run a focus session, add an expense, open Week and Insights, change to night, log out, log in again.

## Problems found and fixed

The High and Medium ones are also in the list in [README.md](README.md), numbers 36 to 41.

| Problem | Level | Now |
|---|---|---|
| On a phone the list of the bell was cut off on the left. The times of the reminders could not be read | 🟠 High | The list is placed from the edge of the screen, and it scrolls when it is long |
| After planning the day, the focus form on Today stayed on "Something else", although an item was on now | 🟡 Medium | The form follows the clock until the user chooses something |
| After Undo in the Wallet, or after closing a message, the keyboard focus was lost | 🟡 Medium | It goes back to where it was, or to the title of the page |
| Insights said "Completed 47%", and right under it "You finished 63% of your plan". The first number counted days to come, so planning ahead made it worse | 🟡 Medium | The tile says how many: "14 of 30 items planned" |
| Login, Register and the password part of Settings scrolled sideways at 320 px in Firefox and WebKit | 🟡 Medium | They fit |
| The map lines and the date tools were calculated again and again. A slow phone needed 1.3 seconds for a full stamp book | 🟡 Medium | Each one is calculated once. The drawings are the same |
| A message covered the open menu on a phone | 🟢 Low | The menu is on top |
| "Change the plan" and "Plan today" were two names for one action | 🟢 Low | Always "Plan today" |
| With text twice as big, Login, Today, Calendar, Week, Routines and Wallet scrolled sideways on a phone, and buttons were cut | 🟢 Low | Everything fits |
| With high contrast, every tab looked open, and bars and punches could not be seen | 🟢 Low | They have their own colours there |
| "Show as a table" was only 21 px high | 🟢 Low | 44 px |
| Lists to choose from were grey in Safari's engine | 🟢 Low | The same look in every browser |
| "Start focus" without a title showed an error, but the focus did not go to the box | 🟢 Low | It goes to the box that is wrong |
| A screen reader met an empty line in "Any time", and a button called only "Nimali" | 🟢 Low | The line is gone. The button is "Nimali: your account" |
| At 400% zoom the list of the bell could not be scrolled with the keyboard | 🟢 Low | The arrow keys scroll it |
| There was no `robots.txt`, so Lighthouse gave 91 for search engines | 🟢 Low | 100 |

## Small things that stay

- A message can cover a button for 4 to 8 seconds. It has a ✕.
- The days of the calendars are 30 to 41 px wide on the smallest phones. Seven days must fit side by side.
- At 320 px a long first name in the top bar is cut ("Ni…"). The menu shows it in full.
- After completing an item on Today, Undo is about 14 Tab presses away. "Reopen" does the same and is the next Tab stop.
- Safari skips links with Tab, unless the user changes that in Safari's settings.

## With people

Give the app to 3 people who do not know it. Ask only: "Plan your day and finish one thing." Do not help. Write down where they stop.

| Person | Phone or computer | Finished without help? | Where did they stop? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

Real phones and NVDA:

| Device | What to do | Result |
|---|---|---|
| Android phone, Chrome | The walk above. Does the bottom bar stay above the phone's own bar? Does the keyboard cover a box? | |
| iPhone, Safari | The same. Does the page zoom in when you touch a box? It must not | |
| NVDA on Windows | Login, Today, the planner. Is every button read with its name? Is "Completed" read after you complete an item? | |

## Done when

- [ ] No open High or Medium problem in [README.md](README.md). All are fixed in the code. Tick this when UI-09, UI-14, UI-15 and UI-16 are merged.
- [x] The walk works with only the keyboard.
- [ ] All 3 people finish without help.
- [x] New problems have their own task or bug file. All were fixed here, so none was needed.

## How to test

1. Follow the tables above and write the results in the README.
