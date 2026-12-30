# MapMyDay: UI report and redesign plan

| | |
|---|---|
| **Date** | 24 and 25 December 2026 |
| **Version checked** | `main` at commit `dc68f1d` (PR #47) |
| **Checked on** | Windows 11, Chrome, all 11 pages, 1440 px and 360 px wide, light and dark |
| **Result** | The app works, but it has no look of its own, and it often hides the thing the user needs next. |
| **New design** | **The Course**: your day is a map, tasks are checkpoints, and finishing one punches your card. See [THEME.md](THEME.md). |
| **Status** | UI-01 to UI-05 (PR #49), UI-06 (PR #57), UI-07 (PR #56), UI-08 (PR #55), UI-10 (PR #58), UI-11 (PR #53), UI-12 (PR #54) and UI-13 (PR #59) are done. See the list of tasks for the others. |

Everything in this folder is also in one file, for reading or printing: [MapMyDay-UI-Design.pdf](MapMyDay-UI-Design.pdf). It is a copy made on 25 December 2026. The .md files are the ones to keep up to date.

## Before and after

The Today page before:

![The old Today page: blue buttons, grey cards, and the focus form above the tasks](images/today-before.png)

The same day now:

![The new Today page: what is on now in yellow, a punch card, and the day as a route on a map](images/today-day.png)

![The same page at night: dark green paper with a pink route](images/today-night.png)

![Today on a phone, day and night, with the bar at the bottom](images/today-phone.png)

## Problems found

Levels: **High** = users get lost, or use the app wrongly. **Medium** = slower or less clear. **Low** = small.

"Fixed" means fixed in PR #49, if nothing else is written.

| # | Problem | HCI rule it breaks | Level | Task | Status |
|---|---|---|---|---|---|
| 1 | "New task" did two different things: the top button opened the day planner, the Tasks page button opened a task form | Consistency | 🟠 High | UI-04 | Fixed |
| 2 | Login opened Dashboard, which does not say what to do now. Today does | Match the user's goal | 🟠 High | UI-04 | Fixed |
| 3 | On Today, a focus form with up to 4 fields was above the tasks | Most important thing first | 🟠 High | UI-05 | Fixed |
| 4 | A red Delete on every card was louder than "Mark done" | Visual hierarchy, error prevention | 🟠 High | UI-03 | Fixed |
| 5 | Tasks lists only the last 7 days. A task saved for a later day is not there | Show the state of the system | 🟠 High | UI-09 | Built, waiting for merge |
| 6 | Opening or refreshing Tasks shows only today's tasks. This is a real bug: [BUG-008](../bugs/BUG-008-tasks-page-shows-only-today.md) | Show the state of the system | 🟠 High | BUG-008 | Fixed in PR #51 |
| 7 | No brand: standard blue and grey, the system font, and a purple lightning icon that matched nothing | Identity | 🟠 High | UI-01, UI-02 | Fixed |
| 8 | One card style for everything, and cards hardly differed from the page (contrast 1.05:1) | Visual hierarchy | 🟡 Medium | UI-01, UI-05 | Fixed on Today. The other pages followed with UI-06 to UI-15 |
| 9 | Today had 7 equal blue Complete buttons | Visual hierarchy | 🟡 Medium | UI-05 | Fixed |
| 10 | Seven equal links, and on phones all of them were behind "Menu" | Recognise, do not remember | 🟡 Medium | UI-04 | Fixed |
| 11 | Focus metrics can only be reached from a link on Insights | Recognise, do not remember | 🟡 Medium | UI-14 | Built, waiting for merge |
| 12 | Finishing a task had no Undo, and Reopen was inside a closed section | User control | 🟡 Medium | UI-03, UI-05 | Fixed |
| 13 | No icon set: an emoji bell and the text marks ‹ › × | Consistency | 🟡 Medium | UI-02 | Fixed |
| 14 | While loading, the whole page is replaced by a spinner, title too. Empty pages are only text | Feedback | 🟡 Medium | UI-15 | Built, waiting for merge |
| 15 | Dark mode users could see a white flash when the page loads | Comfort | 🟡 Medium | UI-01 | Fixed |
| 16 | The day boxes on Week look like buttons but do nothing | Looks must match behaviour | 🟡 Medium | UI-08 | Fixed in PR #55 |
| 17 | Calendar says "9 planned" and shows 3, with no "6 more". The 3 are the first of the day, even if they are over | Show the state of the system | 🟡 Medium | UI-07 | Fixed in PR #56 |
| 18 | The same day is counted differently: 10 items on Today, 9 on Calendar. A routine step without a time is left out | Consistency | 🟡 Medium | UI-07 | Fixed in PR #56. The Week page had it too |
| 19 | "Completion per day" draws a day with nothing planned as 0%, which looks like failure | Honest charts | 🟡 Medium | UI-14 | Built, waiting for merge |
| 20 | Wallet shows Spent 4,670, Budget 2,200 and Left 50 side by side. The numbers are right, but they do not seem to add up | Clear meaning | 🟡 Medium | UI-13 | Fixed in PR #59 |
| 21 | Focus offers the minutes left in the slot, even if only 3 are left | Useful defaults | 🟢 Low | UI-11 | Fixed in PR #53 |
| 22 | Different words for one action ("Edit Schedule", "Plan today"), and "1 sessions" | Consistency | 🟢 Low | UI-04 | Fixed |
| 23 | New routines and categories still get the old blue as their colour | Consistency | 🟢 Low | UI-10 | Fixed in PR #58 |
| 24 | On Focus metrics the text under the title touched the tiles | Spacing | 🟢 Low | UI-01 | Fixed |
| 25 | On a phone, a running focus timer made every page too wide and covered the bell (found 30 December 2026) | Nothing in the way | 🟡 Medium | UI-11 | Fixed in PR #53 |
| 26 | When the focus time was up in a hidden tab, nothing told the user (found 30 December 2026) | Feedback | 🟡 Medium | UI-11 | Fixed in PR #53 |
| 27 | The focus form kept old minutes, and "Focus on this" was gone after a session (found 30 December 2026) | Show the state of the system | 🟡 Medium | UI-11 | Fixed in PR #53 |
| 28 | After a wrong password the keyboard focus was lost, and the typed email was gone on Register (found 30 December 2026) | Do not make people repeat work | 🟡 Medium | UI-06 | Fixed in PR #57 |
| 29 | When a day could not be loaded, the planner showed the rows of another day, and Save wrote them over the wrong day (found 30 December 2026) | Error prevention | 🟠 High | UI-10 | Fixed in PR #58 |
| 30 | Escape threw away a typed plan or routine without asking (found 30 December 2026) | User control | 🟡 Medium | UI-10 | Fixed in PR #58 |
| 31 | "Delete category" in the Wallet also removed its budgets of every other month, without asking (found 30 December 2026) | Error prevention | 🟠 High | UI-13 | Fixed in PR #59 |
| 32 | On Insights, a new title such as "The last 90 days" stood over the numbers of other days while loading, or for good after a slow answer (found 30 December 2026) | Show the state of the system | 🟠 High | UI-14 | Built, waiting for merge |
| 33 | With the server off, Try again made pages say that a planned day was empty (found 30 December 2026) | Show the state of the system | 🟠 High | UI-15 | Built, waiting for merge |
| 34 | A page file that could not be loaded turned the whole app white (found 30 December 2026) | Help users recover from errors | 🟠 High | UI-15 | Built, waiting for merge |
| 35 | After a refresh, the title and the menu were missing until the server answered, up to a minute (found 30 December 2026) | Feedback | 🟠 High | UI-15 | Built, waiting for merge |
| 36 | On a phone the list of the bell was cut off, so the times of the reminders could not be read (found 30 December 2026) | Show the state of the system | 🟠 High | UI-16 | Built, waiting for merge |
| 37 | After planning the day, the focus form stayed on "Something else", although an item was on now (found 30 December 2026) | Useful defaults | 🟡 Medium | UI-16 | Built, waiting for merge |
| 38 | After Undo in the Wallet, or after closing a message, the keyboard focus was lost (found 30 December 2026) | User control | 🟡 Medium | UI-16 | Built, waiting for merge |
| 39 | "Completed 47%" on Insights counted days to come, so planning ahead made it worse (found 30 December 2026) | Honest charts | 🟡 Medium | UI-16 | Built, waiting for merge |
| 40 | Login, Register and Password scrolled sideways at 320 px in Firefox and WebKit (found 30 December 2026) | Nothing in the way | 🟡 Medium | UI-16 | Built, waiting for merge |
| 41 | The map lines kept a slow phone busy for more than a second (found 30 December 2026) | Feedback | 🟡 Medium | UI-16 | Built, waiting for merge |

The final check also found ten Low problems. They are in [UI-16](UI-16-final-check.md).

**Already good, and kept:** the skip link, keyboard calendars, messages for screen readers, the focus moving to the page title, the confirm dialog before a delete, and a table for every chart.

## Tasks

| Task | What | Status |
|---|---|---|
| [UI-01](UI-01-colours-and-fonts.md) | Colours, fonts, no white flash | Done in PR #49 |
| [UI-02](UI-02-icons-and-logo.md) | Icons, logo, tab icon | Done in PR #49 |
| [UI-03](UI-03-buttons-and-messages.md) | Buttons, inputs, dialogs, messages with Undo | Done in PR #49 |
| [UI-04](UI-04-navigation.md) | Navigation, page names, start page | Done in PR #49 |
| [UI-05](UI-05-today-as-a-course.md) | Today as a course, with the punch card | Done in PR #49 |
| [UI-06](UI-06-login-and-register.md) | Login and Register | Done in PR #57 |
| [UI-07](UI-07-calendar.md) | Calendar | Done in PR #56 |
| [UI-08](UI-08-week-and-recap.md) | Week and the weekly recap | Done in PR #55 |
| [UI-09](UI-09-tasks.md) | Tasks, with later days | Built, waiting for merge |
| [UI-10](UI-10-routines-and-planner.md) | Routines and the day planner | Done in PR #58 |
| [UI-11](UI-11-focus-scene.md) | Full-screen focus scene | Done in PR #53 |
| [UI-12](UI-12-streaks-and-stamps.md) | Kind streaks and stamps | Done in PR #54 |
| [UI-13](UI-13-wallet.md) | Wallet | Done in PR #59 |
| [UI-14](UI-14-insights.md) | Insights and Focus metrics | Built, waiting for merge |
| [UI-15](UI-15-settings-and-states.md) | Settings; loading, empty and error states | Built, waiting for merge |
| [UI-16](UI-16-final-check.md) | Final check of every page | Built, waiting for merge. Real phones, NVDA and 3 people are open |

When a task is merged, change its status here and in its own file, and add the pull request number.

## Suggested order

1. ~~Merge `feature/course-theme`.~~ Done.
2. ~~BUG-008, then UI-09 on the same page.~~ Built.
3. ~~UI-11 and UI-12.~~ Done.
4. ~~UI-08, UI-07, UI-06.~~ Done.
5. ~~UI-10, UI-13, UI-14, UI-15.~~ Done or built.
6. **Merge UI-09, UI-14, UI-15 and UI-16,** in this order. Then the checks with real phones, NVDA and 3 people.

Use one branch and one pull request for each task.

## The final check (UI-16)

Done on 30 and 31 December 2026 on Windows 11, with the built site and its security headers.

| Area | Result |
|---|---|
| 22 pages and open windows, 5 sizes, day and night, in Chrome, Firefox and WebKit (660 checks) | ✅ axe finds no problem, and nothing scrolls sideways |
| The whole walk with only the keyboard | ✅ Chrome and Firefox 121 of 121, Chrome at 360 px 142 of 142. In WebKit it works to the end; two or three controls were covered for a moment while the page still scrolled |
| Each fix once more, in all three browsers | ✅ 39 of 39 in each |
| 200% and 400% zoom, text twice as big, a phone held sideways, high contrast | ✅ Everything can be read and reached |
| Client tests, lint, build | ✅ 268 of 268, no errors (warnings only) |
| Lighthouse, phone settings, 11 pages | ✅ Accessibility 100, Best practices 100, SEO 100 |
| Speed | ⚠️ 60 to 90 points before the fixes. The test PC was short of memory, so the points say little. Old and new measured in turns: scripts take about a third less time on Login and Today |

Still open: a real Android phone, a real iPhone, real Safari, NVDA, and 3 people who do not know the app. The tables to fill in are in [UI-16](UI-16-final-check.md#with-people).

## What was tested on the new design (PR #49)

| Area | Result |
|---|---|
| Client tests | ✅ 125 of 125 (14 are new) |
| Lint and build | ✅ No errors (warnings only) |
| Accessibility (axe), 11 pages, 3 widths, light and dark | ✅ No problems found |
| Sideways scroll at 360, 768 and 1440 px | ✅ None |
| A full walk in Chrome: login, complete, Undo, reload, focus, planner, dark mode, phone bar | ✅ 28 of 28 |
| Empty day, finished day, and 16 items with long names | ✅ Nothing breaks |
| Reduced motion | ✅ No animation runs |
| Built site with its security headers | ✅ Nothing blocked |
| Size | Main script 419 kB (was 410), styles 42 kB (was 24), fonts about 90 kB |

All pictures and tests used invented data in a separate local database.

## Not tested in PR #49

- Safari, Firefox and real phones. Firefox and Safari's engine: done in UI-16.
- A focus session in the new panel that runs to its natural end. Done in UI-11.
- The whole app with only the keyboard. Done in UI-16.
- Text on top of the map lines: axe cannot measure it, so it was checked by eye.
- The server tests were not run again, because no server code changed.
