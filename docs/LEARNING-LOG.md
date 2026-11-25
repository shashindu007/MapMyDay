# Learning log

Three lines a day: what I built, what confused me, what I now understand.
Every Sunday, copy the weekly review page from 03-SIX-WEEK-PLAN.md below that week.

The plan started on Mon 12 Oct. I paused for exams from 20 Oct to 3 Nov, so the real dates
are later than the plan's dates. Each week below is the plan's week; the days are the days I really worked.

---

## Week 1 — Server and accounts (Steps 1.1–1.10)

### Thu 15 Oct and Fri 16 Oct
- Built: the GitHub repo and the empty folder structure from FILE-STRUCTURE.md (Step 1.1).
- Confused by:
- Now I understand: every file has a fixed place, so later steps only fill in files that already exist.

### Mon 19 Oct
- Built: the server folder with Express, Mongoose, dotenv and nodemon; `GET /health`; config read from `.env` in one place; connect to MongoDB before the server starts (Steps 1.1–1.3).
- Confused by:
- Now I understand: the server should stop at once with a clear message when a setting is missing or the database is down, instead of starting and failing later on the first request.

### Wed 4 Nov (back after exams)
- Built: helmet, CORS, a JSON size limit, rate limits and one error handler (Steps 1.4, 1.5); the User model (Step 1.6); register and login with bcrypt and a 7-day JWT (Step 1.7).
- Confused by:
- Now I understand: middleware runs in order, top to bottom, and the error handler must be last. The password is stored only as a bcrypt hash and is never sent back. A wrong email and a wrong password get the same error, so nobody can find out which emails have accounts.

### Thu 5 Nov
- Built: the login guard and `GET /api/auth/me` (Step 1.8); express-validator rules and stricter limits for register and login (Step 1.9); update-profile, change-password and logout (Step 1.10).
- Confused by:
- Now I understand: a JWT cannot be "deleted", so the user has a `tokenVersion`; change-password and logout raise it, and every old token stops working. update-profile copies only the allowed fields, so nobody can send `tokenVersion` or a password hash in the body.

### Weekly review

```text
Week 1   Dates 15 Oct – 5 Nov (exam pause 20 Oct – 3 Nov)

Steps finished:      10 of 10
Hours worked:        __
"Check yourself" answered without notes:   __ of __

The thing I understand now that I did not last week:

The thing that is still not clear:

One bug I found and how I found it:

Moved to the buffer:   nothing

Plan change for next week:   the plan is about 3 weeks behind because of exams. Keep the order of the steps, move the dates.
```

---

## Week 2 — React app, tasks and categories (Steps 2.1–2.9)

### Thu 5 Nov
- Built: the Vite React app with react-router-dom and axios (Step 2.1); light and dark theme with CSS variables, plus Button and Input (Step 2.2).
- Confused by:
- Now I understand: the theme is only a set of CSS variables on `:root`; dark mode changes the variables, not every component.

### Fri 6 Nov
- Built: one axios client (Step 2.3); the auth API calls, AuthContext, and the Login and Register pages (Step 2.4).
- Confused by:
- Now I understand: one axios instance adds the token to every request and logs out on any 401, so pages never repeat that code. AuthContext keeps the logged-in user in one place, and localStorage keeps it after a refresh.

### Wed 11 Nov
- Built: Spinner and ProtectedRoute, the app shell with the top bar and mobile menu (Step 2.5); categories (Step 2.6); the Task model and routes (Step 2.7); TaskContext and the Tasks page (Step 2.8); toasts and the confirm dialog (Step 2.9).
- Confused by:
- Now I understand: every database query also filters by `user: req.user.id`, so user A gets `404` for user B's ids, as if they did not exist. "Today" must be worked out in the user's timezone, not the server's.

### Weekly review

```text
Week 2   Dates 5 Nov – 11 Nov

Steps finished:      9 of 9
Hours worked:        __
"Check yourself" answered without notes:   __ of __

The thing I understand now that I did not last week:

The thing that is still not clear:

One bug I found and how I found it:

Moved to the buffer:   nothing

Plan change for next week:   build the whole of Week 3 before merging, one branch per step.
```

---

## Week 3 — Schedule, routines and day views (Steps 3.1–3.8)

### Fri 13 Nov
- Built: all of Week 3: the date and time helpers (Step 3.1); ScheduleTask and the schedule service (Step 3.2); the schedule routes and editor with the top-bar "New task" button (Step 3.3); routine templates and the Routines page (Step 3.4); daily routine instances (Step 3.5); routines meet the schedule and the Today page (Steps 3.6, 3.7); the Dashboard and Week pages (Step 3.8).
- Confused by:
- Now I understand: the schedule service checks the whole day first and writes only if everything is fine, so a bad slot never leaves half a day saved. Two slots overlap when `startA < endB` and `startB < endA`. A unique index makes ten identical requests create one routine instance, not ten. Today's buckets (Happening Now, Needs Review, Up next) are pure functions of the items and the time.

### Weekly review

```text
Week 3   Dates 13 Nov (merged 14–17 Nov)

Steps finished:      8 of 8
Hours worked:        __
"Check yourself" answered without notes:   __ of __

The thing I understand now that I did not last week:

The thing that is still not clear:

One bug I found and how I found it:   the browser checks got 429 "Too many requests": run back to back, they went over the API limit of 300 requests per 15 minutes. Restarting the server between checks resets the count.

Moved to the buffer:   nothing

Plan change for next week:
```

---

## Week 4 — Focus, analytics and reminders (Steps 4.1–4.7)

### Tue 17 Nov
- Built: safe localStorage helpers and the focus timer rules; the focus engine and FocusProvider; the focus panel on Today and the timer badge in the top bar (Step 4.1).
- Confused by:
- Now I understand: the timer never counts seconds. It saves when it started and how long it was paused, and works out the time left from the real clock. So it is right after a refresh, in a background tab and after the laptop sleeps.

### Wed 18 Nov
- Built: FocusSession and saving sessions with an offline queue (Step 4.2); dailyStats with one aggregation (Step 4.3); the analytics routes (Step 4.4); the Analytics and Focus Metrics pages with Chart.js (Step 4.5); the reminder rules with Vitest tests (Step 4.6); the notification engine, the bell and the notification settings (Step 4.7).
- Confused by:
- Now I understand: each session has a `client_id`, so sending it twice (after going offline) saves it once. Days with no data are filled with zeros after the database query. With several tabs open, one tab is the "leader" (a key in localStorage that it renews every 10 seconds) and only the leader sends reminders; the `storage` event tells the other tabs to update their bell.

### Wed 25 Nov (catching up)
- Built: deleted the 21 old feature branches; updated HOW-TO-RUN.md; ran the two browser checks that were left over (two tabs open when a reminder comes, and the timer after the laptop sleeps).
- Confused by:
- Now I understand:

### Weekly review

```text
Week 4   Dates 17 Nov – 18 Nov (merged 18–19 Nov)

Steps finished:      7 of 7
Hours worked:        __
"Check yourself" answered without notes:   __ of __

The thing I understand now that I did not last week:

The thing that is still not clear:

One bug I found and how I found it:   Express 5 does not let you change req.query, so the default for ?days was lost. I read the checked values with matchedData() instead.

Moved to the buffer:   snooze for reminders (guide 2.11) → Week 6 buffer.

Plan change for next week:   Week 5 starts on 25 Nov, 3 days after the plan's end date. One branch and one PR per step, each merged before the next one starts.
```

---

## Week 5 — Wallet, settings, security and tests (Steps 5.1–5.8)

Not started yet.
