# MapMyDay Six-Week Plan

- **Start:** Monday 12 October 2026
- **Finish:** Sunday 22 November 2026
- **Time:** 15–25 hours a week — about 3 hours on each weekday, 5 on Saturday, 2–3 on Sunday.

**How the three files work together**

| File | Use it for |
|---|---|
| `03-SIX-WEEK-PLAN.md` (this file) | What to do each day |
| `02-LEARNING-AREAS.md` | Learn the topic first — "Area 5" means section 5 there |
| `01-PROJECT-GUIDE.md` | Build it — "Step 1.7" means Step 1.7 in Part 6 there |

**The daily rhythm (3 hours)**

1. **Learn — 45 minutes.** Read the area. Do its exercises in a scratch folder.
2. **Build — 2 hours.** Do the steps. Type everything yourself.
3. **Close — 15 minutes.** Run the step's check. Commit. Write three lines in your learning log.

---

## The six weeks at a glance

| Week | Dates | You build | You learn | Result on Sunday |
|---|---|---|---|---|
| 1 | 12–18 Oct | Server, database, accounts | HTTP, Express, MongoDB, JWT, validation, Git | A working login API |
| 2 | 19–25 Oct | React app, login pages, tasks, categories | React, Router, Context, axios, ownership | You can log in and manage tasks in the browser |
| 3 | 26 Oct – 1 Nov | Schedule, routines, Today, Dashboard, Week | Data modelling, timezones, safe writes, custom hooks | You can plan a day and see it live |
| 4 | 2–8 Nov | Focus timer, analytics, reminders | Timers, aggregation, charts, notifications, unit tests | Timer, charts and reminders work |
| 5 | 9–15 Nov | Wallet, settings, security, tests | Money, security, API tests, accessibility | All features done and tested |
| 6 | 16–22 Nov | Live website, CI, backups, README | Deployment, DNS, GitHub Actions | A public link you can share |

---

## Before you start — this weekend (10–11 October)

About 2 hours. Do this so Monday is for learning, not installing.

- [ ] Install Node.js 24 LTS, Git and VS Code. Run `node -v` and `git --version`.
- [ ] Install an API tester (Thunder Client in VS Code, or Postman).
- [ ] Install MongoDB Community Server, or create a free Atlas cluster (guide Part 8.2).
- [ ] Create accounts: GitHub (you have it), MongoDB Atlas, Render, Cloudflare.
- [ ] Read guide Parts 1–5 once, slowly. Do not try to remember it all.
- [ ] Open the old DayMap and click through every page. Tick each feature in guide Part 2 as you see it.
- [ ] Open the project folder `C:\Users\shashindu\Shashindu_projects\MapMyDay` in VS Code and look around. Write your notes in `docs/LEARNING-LOG.md`.

---

## Week 1 — Server and accounts

**Monday 12 – Sunday 18 October**

**Goal:** a server that can register a user, log them in, and protect a route.

**Learning areas:** 1 HTTP and REST · 2 Express middleware · 3 Environment variables · 4 MongoDB and Mongoose · 5 Passwords and JWT · 6 Validation · 7 Error handling · 8 Git

| Day | Learn | Build | Hours |
|---|---|---|---|
| Mon 12 Oct | Areas 1, 2, 8 | Step 1.1 project setup · Step 1.2 first server | 3 |
| Tue 13 Oct | Areas 3, 4 | Step 1.3 config and database | 3 |
| Wed 14 Oct | Area 7 | Step 1.4 safety middleware · Step 1.5 error handling | 3 |
| Thu 15 Oct | Area 5 (first half) | Step 1.6 User model · Step 1.7 register and login | 3 |
| Fri 16 Oct | Area 5 (second half) | Step 1.8 auth middleware and `/me` | 3 |
| Sat 17 Oct | Area 6 | Step 1.9 validation · Step 1.10 profile and password | 5 |
| Sun 18 Oct | "Check yourself" for areas 1–8 | Catch up. Test every route by hand | 2 |

**Done when**

- [ ] `GET /health` answers.
- [ ] Register, login and `/me` work in your API tester.
- [ ] A bad email is refused with `400` and a field name.
- [ ] After a password change, the old token gets `401`.
- [ ] The server refuses to start without `JWT_SECRET`.
- [ ] No `.env` file in Git. At least 8 commits with clear messages.

**Explain on Sunday (5 minutes, out loud):** what happens, step by step, between clicking "Log in" and getting a token.

---

## Week 2 — React app, tasks and categories

**Monday 19 – Sunday 25 October**

**Goal:** log in from the browser and create, find, complete and delete tasks.

**Learning areas:** 9 React state and effects · 10 React Router · 11 Context · 12 axios · 13 CSS variables and theme · 14 Ownership

| Day | Learn | Build | Hours |
|---|---|---|---|
| Mon 19 Oct | Areas 9, 13 | Step 2.1 Vite app · Step 2.2 design tokens and theme | 3 |
| Tue 20 Oct | Areas 12, 11 | Step 2.3 API client · Step 2.4 AuthContext, Login, Register | 3 |
| Wed 21 Oct | Area 10 | Step 2.5 routes and app shell | 3 |
| Thu 22 Oct | Area 14 | Step 2.6 categories · start Step 2.7 tasks API | 3 |
| Fri 23 Oct | — | Finish Step 2.7. Do the two-user test | 3 |
| Sat 24 Oct | — | Step 2.8 Tasks page · Step 2.9 toasts and confirm dialog | 5 |
| Sun 25 Oct | "Check yourself" for areas 9–14 | Catch up. Use the app for 15 minutes and list bugs | 2 |

**Done when**

- [ ] You stay logged in after a refresh.
- [ ] Typing `/tasks` while logged out sends you to `/login`.
- [ ] Create, search, filter, complete and delete a task in the browser.
- [ ] User A gets `404` for every one of user B's task ids.
- [ ] Light and dark theme both work and are remembered.

**Explain on Sunday:** how the token gets from the login response into every later request.

---

## Week 3 — Schedule, routines and day views

**Monday 26 October – Sunday 1 November**

**Goal:** plan a day in time slots, add routines, and watch the Today page change as time passes.

**Learning areas:** 15 Data modelling and indexes · 16 Dates and timezones · 17 Race conditions · 18 Pure functions and custom hooks

**This is the hardest week.** Start each day on time.

| Day | Learn | Build | Hours |
|---|---|---|---|
| Mon 26 Oct | Area 16 | Step 3.1 date and time helpers, with tests by hand | 3 |
| Tue 27 Oct | Area 15 | Step 3.2 slots and the schedule service | 3 |
| Wed 28 Oct | — | Step 3.3 schedule API and editor | 3 |
| Thu 29 Oct | — | Step 3.4 routine templates and page | 3 |
| Fri 30 Oct | Area 17 | Step 3.5 daily instances | 3 |
| Sat 31 Oct | Area 18 | Step 3.6 routines meet the schedule · Step 3.7 Today page | 5 |
| Sun 1 Nov | "Check yourself" for areas 15–18 | Step 3.8 Dashboard and Week | 3 |

**Done when**

- [ ] An overlapping slot is refused, and the old day is still there.
- [ ] A weekday routine appears on Monday and not on Sunday.
- [ ] Ten identical requests at once create one instance, not ten.
- [ ] Skipping a routine item marks its slot `missed`.
- [ ] A slot moves from "Happening Now" to "Needs Review" by itself.
- [ ] `isRealDate('2026-02-31')` is `false`.

**If you run short:** build the Dashboard, and move the Week page to the buffer days in week 6.

**Explain on Sunday:** why the server needs the user's timezone to know what "today" is.

---

## Week 4 — Focus, analytics and reminders

**Monday 2 – Sunday 8 November**

**Goal:** a focus timer that survives a refresh, charts from real data, and reminders.

**Learning areas:** 19 Timers and storage · 20 Aggregation · 21 Chart.js · 22 Notification API · 23 Unit testing

| Day | Learn | Build | Hours |
|---|---|---|---|
| Mon 2 Nov | Area 19 | Step 4.1 focus timer | 3 |
| Tue 3 Nov | — | Step 4.2 saving a focus session | 3 |
| Wed 4 Nov | Area 20 | Step 4.3 statistics on demand | 3 |
| Thu 5 Nov | Area 21 | Step 4.4 analytics routes | 3 |
| Fri 6 Nov | — | Step 4.5 charts (Analytics and Focus Metrics pages) | 3 |
| Sat 7 Nov | Areas 23, 22 | Step 4.6 reminder rules with tests · start Step 4.7 | 5 |
| Sun 8 Nov | "Check yourself" for areas 19–23 | Finish Step 4.7 notification engine and bell | 3 |

**Done when**

- [ ] The timer shows the right time after a refresh and after the laptop sleeps.
- [ ] A finished session marks the slot complete and appears in the charts.
- [ ] `/trends?days=7` returns 7 rows, with zeros for empty days.
- [ ] Charts change colour with the theme and have an empty state.
- [ ] At least 8 passing tests for the reminder rules.
- [ ] With two tabs open, a reminder arrives once.

**If you run short:** keep in-app toasts. Move browser notifications and the two-tab rule to week 6.

**Explain on Sunday:** why the timer saves a start time instead of counting seconds.

---

## Week 5 — Wallet, settings, security and tests

**Monday 9 – Sunday 15 November**

**Goal:** every feature finished, the security checklist ticked, and tests that guard the important rules.

**Learning areas:** 24 Money as whole numbers · 25 Web security · 26 API testing · 27 Accessibility

| Day | Learn | Build | Hours |
|---|---|---|---|
| Mon 9 Nov | Area 24 | Step 5.1 money functions with tests · start Step 5.2 | 3 |
| Tue 10 Nov | — | Finish Step 5.2 expenses and budgets API | 3 |
| Wed 11 Nov | — | Step 5.3 Wallet page | 3 |
| Thu 12 Nov | — | Step 5.4 spending calendar · Step 5.5 Settings page | 3 |
| Fri 13 Nov | Area 25 | Step 5.6 security pass (guide Part 7) | 3 |
| Sat 14 Nov | Areas 26, 27 | Step 5.7 server tests · Step 5.8 keyboard and phone | 5 |
| Sun 15 Nov | "Check yourself" for areas 24–27 | Use the whole app as a real user for 30 minutes. Fix what you find | 3 |

**Done when**

- [ ] `parseMoney('19.99')` is exactly `1999`.
- [ ] Adding an expense updates the total, the bar and the chart at once.
- [ ] Clicking a calendar day sends no network request.
- [ ] Every box in guide Part 7 is ticked, and you can explain each one.
- [ ] `npm test` passes in both folders.
- [ ] You can use the app with the keyboard only, and at 360 px wide.

**If you run short:** the spending calendar is the part to move to week 6.

**Explain on Sunday:** three ways someone could attack this app, and what stops each one.

---

## Week 6 — Live for free

**Monday 16 – Sunday 22 November**

**Goal:** a public address that works, automatic tests on GitHub, a backup, and a README you wrote.

**Learning areas:** 28 Deployment, DNS and HTTPS · 29 CI with GitHub Actions

| Day | Learn | Build | Hours |
|---|---|---|---|
| Mon 16 Nov | Area 28 | Step 6.1 make it ready · Step 6.2 database on Atlas (Part 8.2) | 3 |
| Tue 17 Nov | — | Step 6.3 server on Render (8.3) · Step 6.4 client on Cloudflare Pages (8.4) | 3 |
| Wed 18 Nov | — | Step 6.5 test the live site (8.5) · sleeping server and ping (8.6) | 3 |
| Thu 19 Nov | Area 29 | Step 6.6 CI · Step 6.7 first backup (8.7) | 3 |
| Fri 20 Nov | — | **Buffer.** Finish anything moved from weeks 3–5 | 3 |
| Sat 21 Nov | — | **Buffer.** Fix bugs. Optional: Step 6.8 own address (8.8) | 5 |
| Sun 22 Nov | "Check yourself" for areas 28–29 | Step 6.9 README, screenshots, final feature check | 3 |

**Done when**

- [ ] You can register and log in on the live address from your phone.
- [ ] Refreshing `/today` on the live site works.
- [ ] No CORS or CSP error in the browser console.
- [ ] GitHub shows a green tick on your last commit.
- [ ] You have one backup folder on your PC, and you know the restore command.
- [ ] Every feature in guide Part 2 is ticked on the live site.
- [ ] The README is in your own words.

**Explain on Sunday:** draw the live system from memory — three services, who calls whom, and which variable holds each address.

---

## If you fall behind

It will happen at least once. Use this order.

**Never skip (the core):**

1. Accounts and the auth middleware
2. Ownership in every query
3. Tasks
4. Schedule with the overlap rule
5. Routines with daily instances
6. Today page
7. A basic focus timer
8. Wallet: expenses, budgets, totals
9. Deployment

**Move to the week 6 buffer first (in this order):**

1. Browser notifications and the two-tab rule (keep in-app toasts)
2. Spending calendar and day filter
3. Week page
4. Time-management charts in Analytics
5. Focus insights text
6. Profile photo
7. Own domain

**Rules**

- A step is not done until its **Check** passes. Do not move on with a broken step.
- Stuck for more than 45 minutes? Stop. Write down exactly what you expected and what happened. Then ask — a person or an AI — for an **explanation**, not for code.
- If a whole day is lost, use Sunday. If a whole week is lost, drop items from the list above. Do not drop the Sunday review.

---

## Weekly review page

Copy this into your learning log every Sunday.

```text
Week __   Dates ________

Steps finished:      __ of __
Hours worked:        __
"Check yourself" answered without notes:   __ of __

The thing I understand now that I did not last week:

The thing that is still not clear:

One bug I found and how I found it:

Moved to the buffer:

Plan change for next week:
```

---

## After week 6

You will have a working, hosted project that you can explain. Good next steps, one at a time:

1. Refresh tokens in an `httpOnly` cookie, so the token is not in `localStorage`.
2. "Forgot password" by email.
3. Delete my account and all my data.
4. End-to-end tests with Playwright.
5. Convert the server to TypeScript.
