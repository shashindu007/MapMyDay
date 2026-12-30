# MapMyDay Rebuild Guide

**What this is:** a complete guide to rebuild the old DayMap app by yourself, under its new name **MapMyDay**, from a starter folder to a free live website.

**Who it is for:** you — a developer who finished a MERN course and wants to understand every part of this project, not only prompt an AI for it.

**How to use it:** read Parts 1–5 once to see the whole picture. Then follow Part 6 step by step, one week at a time, using the dates in `03-SIX-WEEK-PLAN.md`. Open `02-LEARNING-AREAS.md` when a step names a topic you do not know yet.

**The rule of this guide:** every step gives you the idea and a short pattern. You write the real code. If you copy a whole file from the old project or from an AI, you are back where you started.

---

## Contents

1. What MapMyDay is
2. Feature list
3. Architecture
4. Data model
5. API reference
6. Step-by-step build (6 phases)
7. Security checklist
8. Free hosting
9. Troubleshooting

---

## 1. What MapMyDay is

MapMyDay is a personal day planner. A user signs in and can:

- plan a day as time slots ("09:00–10:00 Study React")
- save repeating routines ("Morning routine, every weekday")
- see what is happening now and what was missed
- run a focus timer on a task
- see charts about completed work and focus time
- record spending and monthly budgets
- get reminders before a task starts

It has two programs:

| Program | What it does | Built with |
|---|---|---|
| **Server** (API) | Stores data, checks who you are, applies the rules | Node.js, Express, MongoDB, Mongoose |
| **Client** (website) | The screens you see and click | React, Vite, React Router, axios, Chart.js |

The client never talks to the database. It only sends HTTP requests to the server.

---

## 2. Feature list

Every feature here exists in the old DayMap code. MapMyDay keeps all of them.

### 2.1 Accounts

- Register with name, email and password. Log in. Stay logged in after a page refresh.
- Profile: name, email, bio, phone, location, profile photo (the browser shrinks the photo before upload).
- Timezone setting. The server uses it to decide what "today" is for each user.
- Currency setting (10 currencies) for the wallet.
- Change password. Log out.

### 2.2 App shell

- Top bar with 7 links: Dashboard, Today, Week, Tasks, Routines, Wallet, Analytics.
- Greeting ("Good morning, Name"), today's date, a "New task" button on every page.
- Notification bell and a user menu.
- Mobile menu button on small screens.
- Light and dark theme.

### 2.3 Dashboard

- Live clock and date.
- A month calendar. Click a date to see how many tasks are planned and the first three.
- "Edit Schedule" for the selected date and "Schedule Tomorrow".
- The next 3 upcoming tasks from the next 7 days.

### 2.4 Schedule editor

- Opens as a panel from any page.
- A day is a list of time slots. Each slot has start time, end time, title, description, priority and status.
- Rules: the end must be after the start, and two slots cannot overlap.
- For today, a new slot starts at the next half hour.

### 2.5 Today page

- One progress line: "3 of 8 done", a progress bar, "Next at 14:00".
- A short summary of the day and today's spending.
- A small focus timer panel.
- Four sections:
    - **Happening Now** — the slot that covers the current time, with a progress bar.
    - **Needs Review** — the time has passed and you did not answer. Buttons: "Complete" or "Didn't do it".
    - **Up next** — later slots, tasks with no time, and routine items with no time.
    - **Done today** — folded away. You can reopen an item.

### 2.6 Week page

- This week, Sunday to Saturday.
- Completed, remaining and completion percent.
- A strip of 7 days, each with its own completion bar.
- Focus minutes, focus sessions and focus success rate for the week.
- One row per day with that day's tasks and routines. A routine that will run on a later day shows as "Planned".

### 2.7 Tasks page

- Three tabs with numbers: **To do** (late, today, later days, no day), **Done** (finished in the last 7 days) and **All**.
- Search by title, description or category. In All, a Filter button for status and day.
- The circle beside a task completes it, with Undo. A finished task can be reopened.
- A late task has a "Move to today" button, with Undo.
- Delete, with a confirm dialog.

### 2.8 Routines

- A routine template has a name, description, colour, icon, an on/off switch and a list of items.
- Each item has a title, notes, duration, and optional start and end time.
- Recurrence: daily, weekdays, weekends, or custom days of the week.
- When you open a day, the server creates that day's copy of each routine (an "instance") and puts its items into the day's schedule.
- You can complete or skip an item. The routine item and its schedule slot stay in step.

### 2.9 Focus mode

- A countdown timer for one piece of work.
- Two modes: bound to the current schedule slot, or free ("ad-hoc") with your own title.
- Choose a duration, a category and a goal. Pause and resume.
- The timer survives page changes and a browser refresh.
- When it ends, the session is saved. A bound task is marked complete. An ad-hoc session creates a completed task.
- Focus tab of Insights: today's focus, daily average, best day, totals, full sessions, and three charts whose titles say the result.

### 2.10 Analytics

- Summary numbers for all time.
- Numbers for one chosen day, this week and this month.
- A line chart of completion percent over the last N days.
- Time management: which hours you finish tasks in, and planned minutes against actual minutes per category.

### 2.11 Notifications

- Reminder before a task starts (you choose how many minutes before).
- Reminder at the start, and a "Did you finish?" reminder at the end.
- A morning summary of the day.
- Quiet hours, when nothing is shown.
- Two places: a small message inside the app (toast) and a browser notification.
- A notification centre under the bell: what was sent today and what is coming up.
- Snooze.
- If the app is open in two tabs, only one tab sends reminders.

### 2.12 Wallet

- Record an expense: amount, category, date, note.
- Spending categories (separate from task categories).
- A monthly budget per category.
- Month selector.
- Totals: spent, budget, remaining, number of categories over budget.
- A bar per category: under, near (80% or more) or over budget.
- A doughnut chart "Where it went" with amount and percent for each category.
- A spending calendar. Click a day to filter the budgets, the chart and the list to that day.

---

## 3. Architecture

### 3.1 How one request travels

```text
Browser
  |  1. user clicks "Save"
  v
React page  ->  context / hook  ->  api client (axios)
                                      |  2. HTTP request + token
                                      v
                                Express server
                                      |
        helmet -> cors -> json parser -> rate limit      (every request)
                                      |
                              route  /api/tasks
                                      |
              auth middleware  ->  validation rules       (per route)
                                      |
                                 controller               (reads req, sends res)
                                      |
                                  service                 (the rules of the app)
                                      |
                                Mongoose model            (shape of the data)
                                      |
                                   MongoDB
                                      |
              3. JSON response goes back up the same path
```

If anything throws an error, Express sends it to one **error handler** at the bottom, which returns a clean JSON message.

### 3.2 The four server layers

| Layer | Job | Must not do |
|---|---|---|
| **Route** | Connects a URL to middleware and a controller | Contain logic |
| **Controller** | Reads the request, calls a service, sends the response | Talk about HTTP inside services |
| **Service** | The rules: "slots cannot overlap", "create today's routine" | Use `req` or `res` |
| **Model** | The shape, limits and indexes of the data | Know about users' requests |

Simple features (categories) can go controller → model. Use a service when the rule touches more than one model.

### 3.3 Folder structure

The project folder is `C:\Users\shashindu\Shashindu_projects\MapMyDay`. Every folder and file below **already exists**. Each code file holds only a comment that says what goes in it and which step builds it. You write everything under that comment.

```text
MapMyDay/
  README.md                short starter; you rewrite it in Step 6.9
  .gitignore               keeps node_modules, .env, dist and backups out of Git
  docs/                    these guides and your LEARNING-LOG.md
  .github/workflows/       you add ci.yml here (Step 6.6)

  server/
    .env.example           the variable names; copy to .env
    tests/                 you add the test files here (Step 5.7)
    src/
      server.js            starts the app (1.2, 1.3)
      app.js               builds the Express app, no listen here (1.2, 1.4, 1.5)
      config/              env.js, db.js
      middleware/          auth.js, validate.js, errorHandler.js, rateLimit.js
      models/              User, Category, Task, ScheduleTask, RoutineTemplate,
                           RoutineInstance, FocusSession, Expense, Budget
      controllers/         auth, category, task, schedule, routine,
                           analytics, wallet  (one ...Controller.js each)
      services/            scheduleService.js, routineService.js,
                           statsService.js, walletService.js
      routes/              one ...Routes.js per controller
      utils/               AppError.js, dates.js, time.js, status.js

  client/
    .env.example           VITE_API_URL
    public/                _redirects, _headers (you fill them in Step 6.1)
    src/
      api/                 client.js, auth.js, categories.js, tasks.js,
                           schedules.js, routines.js, analytics.js, wallet.js
      context/             Theme, Auth, Toast, Task, Schedule, ScheduleEditor,
                           Routine, Focus, Notification, Wallet  (...Context.jsx)
      hooks/               useTodayItems.js, useFocusEngine.js,
                           useNotificationEngine.js
      pages/               Login, Register, Dashboard, Today, Week, Tasks,
                           Routines, Analytics, FocusMetrics, Wallet, Settings
      components/
        common/            Button, Input, Spinner, ProtectedRoute, AppShell,
                           ConfirmDialog, NotificationBell
        tasks/             TaskCard.jsx
        schedule/          ScheduleEditor.jsx
        focus/             FocusPanel.jsx
        wallet/            SpendingCalendar.jsx
      utils/               dates.js, dayItems.js, notificationRules.js,
                           money.js, storage.js
      styles/              tokens.css, base.css
```

Two kinds of files are **not** there yet, because tools create them for you:

- `server/package.json` — made by `npm init` in Step 1.1.
- `client/package.json`, `index.html`, `vite.config.js`, `src/main.jsx`, `src/App.jsx` — made by Vite in Step 2.1.

You may add more files as you build. That is normal.

For a table of every file — what goes in it, its step and its week — see `docs/FILE-STRUCTURE.md`.

`app.js` and `server.js` are separate on purpose. Tests import `app.js` without opening a network port.

### 3.4 Decisions that differ from the old project

| Topic | Old project | Rebuild | Why |
|---|---|---|---|
| Frontend tool | Create React App | Vite | CRA is no longer maintained |
| Record id | Extra `id` field holding a UUID | MongoDB's own `_id` | The UUID field was left over from an old SQL version |
| Ownership | Load the record, then compare `user_id` in JavaScript | Put the owner inside the query | One query, impossible to forget |
| Tokens | Access and refresh tokens look the same | Token has a `type` and a version number | A password change can cancel old tokens |
| Daily statistics | Saved in an `Analytics` collection and updated on every change | Calculated when asked, with aggregation | Fewer places for numbers to go wrong |
| Schedule save | Delete old slots, then check the new ones | Check first, then replace | A bad save can no longer erase the day |
| Request size | 5 MB | 100 KB (profile photo has its own small limit) | Protects the free database |

Keep the field names (`scheduled_date`, `slot_start_time`, `amount_cents`) the same as the old project. Then you can open an old file and compare.

---

## 4. Data model

MongoDB stores **documents** in **collections**. Mongoose gives each collection a **schema** (the allowed fields).

Every collection except `users` has a `user` field that points to its owner, and every query must include it.

Dates are stored as text `YYYY-MM-DD` and times as text `HH:MM`, always with two digits. They are the user's local date and time. This avoids timezone mistakes, and text in this form sorts correctly.

### users

| Field | Type | Notes |
|---|---|---|
| email | String | unique, lowercase |
| passwordHash | String | never returned (`select: false`) |
| name | String | 2–100 characters |
| timezone | String | IANA name such as `Asia/Colombo`; default `UTC` |
| currency | String | one of 10 codes |
| tokenVersion | Number | add 1 to cancel all old tokens |
| notification_preferences | Object | `enabled`, `lead_minutes`, `notify_on_start`, `notify_on_end`, `daily_digest`, `digest_time`, `quiet_hours {enabled, start, end}`, `browser_push` |
| profile_image | String | small image as text; max about 200 KB |
| bio, phone, location | String | short limits |

### tasks

Free tasks that are not tied to a time slot.

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| title | String | required, max 255 |
| description | String | max 2000 |
| category | String | category name |
| priority | String | `low`, `medium`, `high`, `urgent` |
| status | String | `pending`, `in_progress`, `completed`, `cancelled`, `missed` |
| scheduled_date | String | `YYYY-MM-DD` or null |
| scheduled_time | String | `HH:MM` or null |
| duration_minutes, actual_duration_minutes | Number | |
| completed_at | Date | set when status becomes `completed` |

Index: `{ user: 1, scheduled_date: 1 }`.

### categories

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| name | String | max 100 |
| color | String | hex colour such as `#A3157F` |
| icon | String | |
| kind | String | `task` or `spend` |

Unique index: `{ user, kind, name }` — the same name can exist once per kind.

### scheduletasks

One time slot on one day.

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| scheduled_date | String | `YYYY-MM-DD` |
| slot_start_time, slot_end_time | String | `HH:MM` |
| title, description, category, priority, status | | same meaning as tasks |
| duration_minutes, actual_duration_minutes | Number | |
| routine_template, routine_instance, routine_item_id | | filled when the slot came from a routine |
| source | String | `schedule` or `routine` |

Unique index: `{ user, scheduled_date, slot_start_time }`.

The old project also has a `schedules` collection with one document per day. It holds no useful data. You can leave it out.

### routinetemplates

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| name, description, color, icon | | |
| is_active | Boolean | |
| recurrence | Object | `type` (`daily`, `weekdays`, `weekends`, `custom`), `days_of_week` (0–6), `start_date`, `end_date` |
| items | Array | each: `id`, `title`, `notes`, `duration_minutes`, `start_time`, `end_time`, `order` |

Items are **embedded** (stored inside the template) because they are never used alone.

### routineinstances

The copy of a routine for one day.

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| template | ObjectId | which routine |
| date | String | `YYYY-MM-DD` |
| name, color, icon | | copied from the template |
| items | Array | template item fields plus `status` (`pending`, `in_progress`, `completed`, `skipped`), `scheduled_task`, `slot_placed`, `completed_at` |

Unique index: `{ user, template, date }` — one copy per routine per day.

### focussessions

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| client_id | String | made by the browser; the same session sent twice is saved once |
| date | String | `YYYY-MM-DD` |
| start_time, end_time | String | `HH:MM` |
| duration_minutes | Number | 1–1440, on the clock from start to end (pauses included) |
| target_minutes, actual_minutes | Number | what the timer was set to; really focused (pauses not included) |
| status | String | `completed` or `partial` (set by the server: actual ≥ target) |
| schedule_task, task | ObjectId | what the session was for: the slot (bound) or the task it created (ad-hoc) |
| title, category, goal | String | |
| tags | [String] | at most 10 |

Indexes: `{ user: 1, date: 1 }` and unique `{ user: 1, client_id: 1 }`.

### expenses

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| amount_cents | Number | whole number, 1 or more |
| category | ObjectId | a `spend` category, or null |
| date | String | `YYYY-MM-DD` |
| note | String | max 200 |

Indexes: `{ user: 1, date: -1 }` and `{ user: 1, category: 1 }`.

### budgets

| Field | Type | Notes |
|---|---|---|
| user | ObjectId | owner |
| category | ObjectId | a `spend` category |
| period | String | `YYYY-MM` |
| amount_cents | Number | whole number, 1 or more |

Unique index: `{ user, period, category }` — one budget per category per month.

### How they connect

```text
User
 |-- Task
 |-- Category (kind: task | spend)
 |-- ScheduleTask  <-------------------+
 |-- RoutineTemplate                   |  a routine item becomes a slot
 |     `-- RoutineInstance (per day) --+
 |-- FocusSession  --> ScheduleTask or Task
 |-- Expense  --> Category (spend)
 `-- Budget   --> Category (spend)
```

---

## 5. API reference

All routes start with `/api`. All routes except register, login and health need the header `Authorization: Bearer <token>`.

Every response has the same shape:

```json
{ "success": true, "data": { } }
{ "success": false, "message": "What went wrong", "errors": [] }
```

Status codes to use: `200` OK, `201` created, `400` bad input, `401` not logged in or token invalid, `404` not found (also used for "not yours"), `429` too many requests, `500` server error.

### Health

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Is the server alive? Used by the host and the uptime ping |

### Auth — `/api/auth`

| Method | Path | Purpose |
|---|---|---|
| POST | `/register` | Create an account, return user and token |
| POST | `/login` | Return user and token |
| GET | `/me` | The logged-in user |
| PUT | `/update-profile` | Change profile, timezone, currency, notification settings |
| PUT | `/change-password` | Needs the current password |
| POST | `/logout` | Cancel the session |

### Tasks — `/api/tasks`

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | List. Filters: `status`, `priority`, `category`, `scheduled_date`, `date_from` + `date_to`, `completed_from` |
| GET | `/today`, `/week`, `/upcoming` | Ready-made date ranges |
| GET | `/:id` | One task |
| POST | `/` | Create |
| PUT | `/:id` | Update |
| DELETE | `/:id` | Delete |
| PATCH | `/:id/status` | Change only the status |
| PATCH | `/:id/complete` | Shortcut for status `completed` |
| POST | `/bulk-delete` | Delete several by id |

### Categories — `/api/categories`

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | List; `?kind=task` or `?kind=spend` |
| GET | `/:id` | One category |
| POST | `/` | Create |
| PUT | `/:id` | Update name, colour, icon |
| DELETE | `/:id` | Delete (refused when a spend category still has expenses) |

### Schedules — `/api/schedules`

| Method | Path | Purpose |
|---|---|---|
| GET | `/today`, `/tomorrow` | The day's slots |
| GET | `/range` | Slots between `start_date` and `end_date` |
| GET | `/:date` | Slots for one date |
| POST | `/` | Save slots for a date |
| PUT | `/:date` | Replace all slots for a date |
| PATCH | `/tasks/:id` | Edit one slot |
| PATCH | `/tasks/:id/status` | Change one slot's status |
| DELETE | `/tasks/:id` | Delete one slot |
| DELETE | `/:date` | Clear a date |

### Routines — `/api/routines`

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | List templates; `?active_only=true` |
| GET | `/:id` | One template |
| POST | `/` | Create a template with items |
| PUT | `/:id` | Update |
| DELETE | `/:id` | Delete the template and its instances |
| PATCH | `/:id/activate` | Switch on or off |
| GET | `/daily/:date` | That day's instances (creates them if missing) |
| PATCH | `/instances/:id/items/:itemId` | Edit one item of one day |
| PATCH | `/instances/:id/items/:itemId/complete` | Set an item `completed` or `skipped` |

### Analytics — `/api/analytics`

| Method | Path | Purpose |
|---|---|---|
| GET | `/summary` | All-time totals |
| GET | `/daily/:date` | One day |
| GET | `/weekly`, `/monthly` | A week or month |
| GET | `/trends?days=30` | Completion percent per day |
| GET | `/time-management?days=30` | Hour-of-day and planned-vs-actual per category |
| GET | `/focus-insights?days=14` | Focus totals, daily, weekly (whole weeks), by category |
| GET | `/focus-sessions` | Raw sessions in a date range |
| POST | `/focus-session` | Save one finished focus session |

### Wallet — `/api/wallet`

| Method | Path | Purpose |
|---|---|---|
| GET | `/summary?period=YYYY-MM` | Totals and one row per category |
| GET | `/today` | Today's spend total and count |
| GET | `/expenses?period=YYYY-MM` | The month's expenses |
| POST | `/expenses` | Add |
| PUT, DELETE | `/expenses/:id` | Edit or remove |
| GET | `/budgets?period=YYYY-MM` | The month's budgets |
| POST | `/budgets` | Add |
| PUT, DELETE | `/budgets/:id` | Change the amount or remove |

---

## 6. Step-by-step build

Six phases, one per week. Each step has the same parts:

- **Goal** — what exists when you finish.
- **Idea** — the concept, in plain words.
- **Pattern** — a short piece of code that shows the idea. Not the whole file.
- **Your task** — what you write.
- **Check** — how you know it works.
- **Watch out** — the mistake people usually make here.

Commit to Git after every step. Write the commit message yourself.

---

### Phase 1 — Server foundation and accounts (Week 1)

#### Step 1.1 — Tools and the project folder

**Goal:** the `MapMyDay` project folder is a Git repository, connected to GitHub, with the server packages installed.

**Your task**

- Install Node.js 24 LTS, Git, VS Code, and an API tester (Thunder Client in VS Code, or Postman).
- Install MongoDB Community Server on your PC, or create a free Atlas cluster now (Part 8.2).
- Open `C:\Users\shashindu\Shashindu_projects\MapMyDay` in VS Code. Read Part 3.3, then open five starter files and read their comments.
- Read `.gitignore` and say, for each line, what it keeps out of Git and why.
- The folder is already a clone of your GitHub repository `MapMyDay` (`https://github.com/shashindu007/MapMyDay.git`), so there is no `git init` to run. Commit the starter files and push. Do not build inside the old DayMap project in `C:\xampp\htdocs\DayMap`.
- In `server/`: `npm init -y`, then install `express mongoose dotenv`.
- Copy `server/.env.example` to `server/.env`.

**Check:** `git status` shows no `node_modules` and no `.env`.

**Watch out:** the old repository is public. Never commit a real `.env` file. Commit `.env.example` with fake values instead.

#### Step 1.2 — The smallest Express server

**Goal:** `GET /health` answers with JSON.

**Idea:** Express is a list of functions. A request goes through them in order until one sends a response.

**Pattern**

```js
// src/app.js
const express = require('express');
const app = express();
app.get('/health', (req, res) => res.json({ ok: true }));
module.exports = app;

// src/server.js
require('dotenv').config();
const app = require('./app');
const port = process.env.PORT || 3010;
app.listen(port, () => console.log(`API on port ${port}`));
```

**Your task:** add `"dev": "node --watch src/server.js"` (Node restarts the server when you save a file) and `"start": "node src/server.js"` to `package.json`.

**Check:** open `http://localhost:3010/health` in the browser.

#### Step 1.3 — Configuration and MongoDB

**Goal:** the server reads settings from `.env` and connects to the database before it starts listening.

**Idea:** anything that changes between your PC and the live site (database address, secret, allowed website) is an **environment variable**. Code reads it from `process.env`.

**Pattern**

```js
// src/config/db.js
const mongoose = require('mongoose');
const connectDb = () => mongoose.connect(process.env.MONGODB_URI);
module.exports = { connectDb };
```

**Your task**

- Write `src/config/env.js` that reads every variable once and **stops the server** with a clear message when `MONGODB_URI` or `JWT_SECRET` is missing.
- In `server.js`, connect first, then call `app.listen`.

**Check:** remove `JWT_SECRET` from `.env`; the server must refuse to start.

**Watch out:** put the database name in the address: `mongodb://127.0.0.1:27017/mapmyday`. Without it, Mongoose uses a database called `test`.

#### Step 1.4 — Safety middleware

**Goal:** every request passes through security headers, an origin check, a size limit and a rate limit.

**Idea:** **middleware** is a function that runs before your route. Order matters.

**Pattern**

```js
app.set('trust proxy', env.TRUST_PROXY); // how many machines the host puts in front
app.use(helmet());                       // safe HTTP headers
app.use(cors({ origin: allowedOrigins })); // which websites may call the API
app.use(express.json({ limit: '100kb' })); // read JSON, refuse huge bodies
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));
```

**Your task:** install `helmet cors express-rate-limit morgan`. Build `allowedOrigins` from a comma-separated `CORS_ORIGIN` variable.

**Check:** send a 200 KB JSON body; you get `413`. Call the API from a page on another port that is not in the list; the browser blocks it.

**Watch out:** without `trust proxy`, a host like Render makes every user look like one IP address, and one busy user locks out everyone. The number must match the host: too low and visitors share one limit, too high and a visitor can fake an address. Never use `true`. Measure it on the live server (Part 8.3).

#### Step 1.5 — One place for errors

**Goal:** any error becomes a clean JSON response. No stack trace reaches the user.

**Idea:** throw an error anywhere; one handler at the bottom of `app.js` turns it into a response.

**Pattern**

```js
// src/utils/AppError.js
class AppError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// src/middleware/errorHandler.js  (4 arguments = error handler)
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Server error' : err.message
  });
};
```

**Your task:** add a `notFound` handler before it. Map Mongoose's duplicate-key error (code `11000`) to `400`, and its `CastError` and `ValidationError` to `400`.

**Check:** `GET /api/nothing` returns `404` JSON. A route that does `throw new AppError(400, 'Bad')` returns `400` JSON.

**Watch out:** `npm install express` now gives Express 5, where an error thrown in an `async` handler reaches the error handler by itself. In Express 4 you had to wrap every handler. Know which version you have.

#### Step 1.6 — The User model

**Goal:** a schema that describes one account.

**Pattern**

```js
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true,
           lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  timezone: { type: String, default: 'UTC' },
  tokenVersion: { type: Number, default: 0 }
}, { timestamps: true });
```

**Your task:** add a `toJSON` transform that renames `_id` to `id` and removes `__v`.

**Check:** create a user in a small script and print it; there is no password field in the output.

**Watch out:** `select: false` hides the hash from normal queries. Login must ask for it with `.select('+passwordHash')`.

#### Step 1.7 — Register and login

**Goal:** `POST /api/auth/register` and `POST /api/auth/login` return a user and a token.

**Idea:** never store a password. Store a **hash** (a one-way scramble) made by bcrypt. A **JWT** is a signed note that says "this is user X". The server can check the signature without a database of sessions.

**Pattern**

```js
const passwordHash = await bcrypt.hash(password, 12);

const token = jwt.sign(
  { sub: user.id, type: 'access', tv: user.tokenVersion },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);
```

**Your task**

- Install `bcryptjs jsonwebtoken`.
- Register: refuse an email that already exists. Login: compare with `bcrypt.compare`.
- Use the **same** error message for "no such email" and "wrong password".

**Check:** register, then log in with a wrong password (`401`), then with the right one (`200` and a token). Paste the token into jwt.io and read what is inside.

**Watch out:** a JWT is signed, not hidden. Anyone can read it. Never put a password or secret inside.

#### Step 1.8 — Auth middleware and "who am I"

**Goal:** `GET /api/auth/me` works only with a valid token.

**Pattern**

```js
const payload = jwt.verify(token, process.env.JWT_SECRET);
if (payload.type !== 'access') throw new AppError(401, 'Invalid token');

const user = await User.findById(payload.sub).select('-profile_image');
if (!user || user.tokenVersion !== payload.tv) {
  throw new AppError(401, 'Invalid token');
}
req.user = user;
next();
```

**Your task:** read the token from the `Authorization: Bearer ...` header. Catch errors from `jwt.verify` and answer `401`.

**Check:** no header → `401`. Changed one letter of the token → `401`. Good token → your user.

**Watch out:** this middleware runs on every request. Do not load big fields here. That is why the profile photo is left out.

#### Step 1.9 — Check the input

**Goal:** bad input is refused before it reaches your logic.

**Idea:** never trust what the client sends. Check type, length and format on the server, even if the form already checks.

**Pattern**

```js
const registerRules = [
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 72 }),
  body('name').trim().isLength({ min: 2, max: 100 }),
  validate            // your function: collects errors, answers 400
];
router.post('/register', authLimiter, registerRules, register);
```

**Your task:** install `express-validator`. Write the `validate` function. Add rules for login.

**Check:** register with `"email": "abc"`; you get `400` and a list that names the field.

**Watch out:** in the old project the login limiter ignored successful requests, so nobody was ever stopped from creating thousands of accounts. Give register its own limiter that counts every request.

#### Step 1.10 — Profile and password change

**Goal:** `PUT /update-profile` and `PUT /change-password`.

**Idea:** only allow the fields you name (an **allow-list**). When the password changes, add 1 to `tokenVersion` so every old token stops working, then return a new token.

**Your task**

- Update only `name`, `email`, `timezone`, `bio`, `phone`, `location`. Ignore everything else in the body.
- Check the timezone is real: `new Intl.DateTimeFormat('en', { timeZone })` throws when it is not.
- Wrong current password → answer `400`, not `401`.

**Check:** change the password; the old token now gets `401`; the new one works.

**Watch out:** in the old project a wrong current password returned `401`, and the website treats every `401` as "session ended", so a typing mistake logged the user out.

---

### Phase 2 — React app, tasks and categories (Week 2)

#### Step 2.1 — A Vite React app

**Goal:** the client runs on `http://localhost:5173`.

**Your task**

- In `client/`: `npm create vite@latest . -- --template react`. Vite says the folder is not empty — choose **Ignore files and continue**. It adds its own files next to your starter files. Then `npm install`.
- Install `react-router-dom axios`.
- Copy `client/.env.example` to `client/.env`.
- Add `http://localhost:5173` to the server's `CORS_ORIGIN`.

**Check:** `npm run dev` shows the starter page. `npm run build` creates a `dist/` folder.

**Watch out:** Vite only shows variables that start with `VITE_`, and you read them with `import.meta.env.VITE_API_URL`, not `process.env`. They are placed into the code at build time, so they are public. Never put a secret in the client.

#### Step 2.2 — Design tokens and theme

**Goal:** one set of colours and sizes used everywhere, with light and dark mode.

**Idea:** define values once as CSS variables. Dark mode only changes the variables.

**Pattern**

```css
:root            { --bg: #ffffff; --text: #111827; --primary: #3b82f6; }
[data-theme=dark]{ --bg: #0f172a; --text: #e5e7eb; --primary: #60a5fa; }
body { background: var(--bg); color: var(--text); }
```

**Your task:** write a `ThemeContext` that sets `data-theme` on `<html>` and remembers the choice in `localStorage`. Build `Button` and `Input` components that use only variables.

**Check:** the whole page changes with one click and stays changed after a refresh.

#### Step 2.3 — The API client

**Goal:** one axios instance that adds the token and understands errors.

**Pattern**

```js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 70000            // a sleeping free server needs up to a minute
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

**Your task:** add a response interceptor. Return `response.data`. On `401`, clear the saved session and go to `/login`.

**Check:** delete the token in DevTools and click something; you land on the login page.

**Watch out:** only `401` means "session ended". Every other error must stay on the page and show a message.

#### Step 2.4 — AuthContext, Login and Register

**Goal:** the app knows who is logged in.

**Idea:** **Context** holds data that many pages need. A page reads it with a hook (`useAuth()`), so you do not pass props through every level.

**Your task**

- `AuthContext` holds `user`, `loading`, and the functions `login`, `register`, `logout`, `updateProfile`.
- On app start, when a token exists, call `GET /auth/me` to confirm it.
- Build Login and Register pages with **controlled inputs** and show server errors under the form.

**Check:** log in, refresh the page, you are still logged in. Log out, refresh, you are not.

**Watch out:** show a loading state while `/auth/me` runs. Otherwise a logged-in user sees the login page flash.

#### Step 2.5 — Routes and the app shell

**Goal:** private pages, a top bar, and redirects.

**Pattern**

```jsx
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to="/login" replace />;
};
```

**Your task:** create empty pages for all 7 links plus Settings. Build the header (links, date, user menu, mobile menu). Send unknown URLs to `/dashboard`.

**Check:** type `/today` while logged out; you go to `/login`.

#### Step 2.6 — Categories

**Goal:** full create, read, update, delete (CRUD) for categories on the server.

**Idea:** a **unique index** makes the database itself refuse duplicates. Your code check is polite; the index is the guarantee.

**Pattern**

```js
categorySchema.index({ user: 1, kind: 1, name: 1 }, { unique: true });
```

**Your task:** model, routes and controller. `kind` can be set when creating, never changed after.

**Check:** create "Study" twice; the second answers `400` with a clear message, not `500`.

#### Step 2.7 — Tasks on the server

**Goal:** the task API from Part 5.

**Idea:** the owner goes **inside the query**. A record that belongs to someone else is simply "not found".

**Pattern**

```js
const task = await Task.findOneAndUpdate(
  { _id: req.params.id, user: req.user.id },      // id AND owner
  { $set: pick(req.body, ALLOWED_FIELDS) },
  { new: true, runValidators: true }
);
if (!task) throw new AppError(404, 'Task not found');
```

**Your task**

- All routes from the table. Validate every field. Add `maxlength` to `description`.
- Filters: accept only plain text values and only known statuses and priorities.
- Set `completed_at` whenever the status changes.
- Return at most 100 tasks per request (`?page=`).

**Check:** make two users in your API tester. User A must get `404` for every one of user B's task ids, on GET, PUT, PATCH and DELETE.

**Watch out:** `updateOne` and `findOneAndUpdate` skip schema checks unless you pass `runValidators: true`.

#### Step 2.8 — Tasks page

**Goal:** the Tasks page from 2.7 of the feature list.

**Idea:** keep only the raw list in state. Everything else (filtered, grouped, counted) is **calculated** from it with `useMemo`. Do not store what you can calculate.

**Your task:** `TaskContext` with `fetchTasks`, `createTask`, `updateTaskStatus`, `deleteTask`. Search box, status filter, day filter, groups by day, result count.

**Check:** the count always equals the number of cards on screen.

#### Step 2.9 — Toasts and a confirm dialog

**Goal:** two reusable pieces: a small message that disappears, and "Are you sure?".

**Your task:** `ToastContext` with `pushToast(message, tone)`. `ConfirmDialog` that closes on Escape and returns focus to the button that opened it.

**Check:** deleting a task asks first, then shows "Task deleted".

---

### Phase 3 — Schedule, routines and day views (Week 3)

#### Step 3.1 — Dates and times done right

**Goal:** small, tested helper functions that every later step uses.

**Idea:** "today" depends on where the user is. The server may run in another country. So the server asks: what is the date **in this user's timezone**?

**Pattern**

```js
// "2026-10-26" as seen in the user's timezone
const userToday = (timeZone) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());

// true only for a date that really exists
const isRealDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
```

**Your task:** write `userToday`, `isRealDate`, `addDays`, `monthRange('2026-02')`, `toMinutes('09:30')`, and `padTime('9:5')` → `'09:05'`.

**Check:** `isRealDate('2026-02-31')` is `false`. `monthRange('2028-02').end` is `2028-02-29`.

**Watch out:** `new Date().toISOString().slice(0, 10)` gives the UTC date. In Sri Lanka it is the wrong day from midnight until 05:30.

#### Step 3.2 — Slots and the schedule service

**Goal:** a service that saves a day's slots safely.

**Idea:** check everything first. Change the database only when the whole input is good.

**Pattern**

```js
const overlaps = (a, b) => a.start < b.end && b.start < a.end;

async function replaceDay(userId, date, slots) {
  const clean = normalizeSlots(slots);     // throws AppError(400) if bad
  await ScheduleTask.deleteMany({ user: userId, scheduled_date: date });
  return ScheduleTask.insertMany(clean.map(toDocument(userId, date)));
}
```

**Your task:** `normalizeSlots` must pad times, require end after start, sort by start, and refuse overlaps.

**Check:** save a good day, then send a day with two overlapping slots. You get `400` and the good day is still there.

**Watch out:** this is the exact bug in the old project — it deleted first and checked after.

**Watch out:** two saves of one day at the same moment can both delete first and then both add, so the day gets slots from both. `utils/inTurn.js` runs one user's schedule requests one after another.

**Watch out:** a slot that stays in the day must keep its id. The focus timer, other tabs and the reminders remember it. Compare a sent id only with the user's own slots of that day, never search the database with it.

#### Step 3.3 — Schedule API and editor

**Goal:** the schedule routes, a `ScheduleContext`, and the editor panel.

**Idea:** the context keeps a cache: `scheduleByDate['2026-10-26']`. Pages read from the cache; a fetch fills it.

**Your task**

- Routes from Part 5. Limit `/range` to 31 days.
- `ScheduleEditorContext` so any page can call `openEditor(date)`.
- The editor checks overlap in the browser too, for a fast message. The server check stays.

**Check:** the "New task" button in the header opens the editor from every page.

#### Step 3.4 — Routine templates

**Goal:** create and edit routines with their items.

**Idea:** items live inside the template document. Use **embedding** when the child is never needed without its parent.

**Your task:** model, routes, and the Routines page with a form that can add and remove items and pick days of the week.

**Check:** a `custom` routine with no days selected is refused with `400`.

#### Step 3.5 — Daily instances

**Goal:** opening a date creates that day's copy of each active routine that runs on that weekday.

**Idea:** the page asks for the schedule and the routines at the same time. Both requests may try to create the same instance. An **upsert** ("insert if missing") plus a unique index makes this safe.

**Pattern**

```js
await RoutineInstance.updateOne(
  { user: userId, template: template.id, date },
  { $setOnInsert: { name: template.name, items: buildItems(template) } },
  { upsert: true }
);
```

**Your task:** write `matchesRecurrence(recurrence, date)` and `ensureDailyInstances(userId, date)`. If the upsert still hits a duplicate-key error (code `11000`), ignore it — the other request won.

**Check:** send the same `GET /routines/daily/:date` request 10 times at once; there is exactly one instance per routine and no `500`.

#### Step 3.6 — Routines meet the schedule

**Goal:** routine items with a time appear as slots. Completing one side updates the other.

**Idea:** two collections use different words: a slot is `missed`, a routine item is `skipped`. Write one small translation function for each direction and use it everywhere.

**Your task:** build slots from instance items (skip any that would overlap an existing slot). Store the slot's id on the item. When a status changes, update the partner.

**Check:** skip a routine item; its slot shows `missed`. Complete the slot; the item shows `completed`. Delete a routine slot and open the day again; it stays deleted, and the next day still has it.

**Watch out:** "no slot" can mean "never placed" or "the user deleted it". `slot_placed` tells them apart. Look for the slot by its id and then by its routine link before you decide it was deleted.

**Watch out:** always look up the instance with the user in the query. The old project updated routine items by id alone.

#### Step 3.7 — Today page

**Goal:** the four sections from 2.5.

**Idea:** turn both record types (slot and free task) into **one common shape** first. Then sort them into buckets with one **pure function** (no React, no network), which is easy to test.

**Pattern**

```js
// first match wins, so an item is in exactly one bucket
if (item.status === 'completed')            buckets.completed.push(item);
else if (isMissed(item))                    buckets.incomplete.push(item);
else if (item.startMinutes == null)         buckets.anytime.push(item);
else if (item.endMinutes <= nowMinutes)     buckets.needsReview.push(item);
else if (item.startMinutes <= nowMinutes)   buckets.current.push(item);
else                                        buckets.upcoming.push(item);
```

**Your task:** `normalizeDayItem`, `bucketDayItems`, `summarizeDay` in `utils/dayItems.js`. A `useTodayItems` hook that joins the three caches. Then the page.

**Check:** set a slot to end one minute from now. Watch it move from "Happening Now" to "Needs Review" without a refresh.

#### Step 3.8 — Dashboard and Week

**Goal:** the pages from 2.3 and 2.6.

**Your task**

- Dashboard: clock, a calendar (build a simple month grid yourself, or use `react-calendar`), selected-day preview, upcoming list.
- Week: load the week's tasks and slots, group by day, show totals.
- Refresh when the browser tab becomes visible again, not on a timer.

**Check:** complete a task on Today, switch to Week; the numbers match.

---

### Phase 4 — Focus, analytics and notifications (Week 4)

#### Step 4.1 — The focus timer

**Goal:** a timer that is right even after a refresh or a sleeping laptop.

**Idea:** do not count ticks. Save **when it started** and calculate the time left from the clock.

**Pattern**

```js
const elapsed = Math.floor((Date.now() - startedAt) / 1000) - pausedSeconds;
const remaining = Math.max(0, durationSeconds - elapsed);
```

**Your task:** a `useFocusEngine` hook, mounted once in a `FocusProvider` above the routes. States: `idle`, `running`, `paused`, `done`. Save the state to `localStorage` per user.

**Check:** start a 5-minute timer, refresh the page, close the laptop for a minute; the time left is still correct.

**Watch out:** always clear a `setInterval` in the cleanup function of `useEffect`, or timers pile up.

#### Step 4.2 — Saving a focus session

**Goal:** `POST /api/analytics/focus-session` and the two ways a session ends.

**Your task**

- Model and validated route.
- Bound mode: mark the slot `completed` and save `actual_duration_minutes`.
- Ad-hoc mode: create a `completed` task so the work shows on Today.
- If the network fails, keep the finished session in `localStorage` and send it later.

**Check:** finish a session offline (DevTools → Network → Offline), go back online; it is saved once, not twice.

#### Step 4.3 — Statistics on demand

**Goal:** a daily summary for any date, calculated when asked.

**Idea:** an **aggregation pipeline** is a list of stages. Each stage takes documents in and passes results on: filter, group, sort.

**Pattern**

```js
const rows = await ScheduleTask.aggregate([
  { $match: { user: userObjectId,
              scheduled_date: { $gte: from, $lte: to } } },
  { $group: { _id: '$scheduled_date',
              total: { $sum: 1 },
              done: { $sum: { $cond: [
                { $eq: ['$status', 'completed'] }, 1, 0] } } } },
  { $sort: { _id: 1 } }
]);
```

**Your task:** one function that returns `total`, `completed`, `scheduled_minutes`, `spent_minutes` per day for a date range, joining tasks and slots.

**Check:** compare with a count you do by hand on five test records.

**Watch out:** inside `aggregate`, Mongoose does not convert a text id for you. Use `new mongoose.Types.ObjectId(id)` in `$match`, or you get zero results and no error.

#### Step 4.4 — Analytics routes

**Goal:** the analytics routes from Part 5.

**Your task:** build them on top of the function from 4.3 and a similar one for focus sessions. Limit `days` to 1–365. Fill days that have no data with zeros so charts have no gaps.

**Check:** `/trends?days=7` returns exactly 7 rows.

#### Step 4.5 — Charts

**Goal:** the Analytics page and the Focus Metrics page.

**Idea:** Chart.js draws on a canvas. `react-chartjs-2` wraps it as components. You register only the chart parts you use.

**Your task:** install `chart.js react-chartjs-2`. Line chart for the trend, bar charts for hours and categories, pie for focus categories. Read colours from your theme so charts change in dark mode. Add a text list or table next to each chart, because a screen reader cannot read a canvas.

**Check:** every chart has a readable empty state ("No data yet") instead of a blank box.

#### Step 4.6 — Reminder rules as pure functions

**Goal:** a function that answers "which reminders are due right now?"

**Idea:** separate **deciding** from **doing**. The deciding function gets items, the time and the settings, and returns a list. It touches nothing else, so you can test it without a browser.

**Your task:** `collectDueTriggers(items, nowMinutes, prefs, firedKeys)` with three types — `pre_start`, `start`, `end`. Skip finished items and items with no time. Write tests with Vitest.

**Pattern**

```js
import { describe, it, expect } from 'vitest';

it('fires a pre-start reminder 30 minutes before', () => {
  const due = collectDueTriggers([slotAt('10:00')], 9 * 60 + 30,
                                 prefs({ lead_minutes: 30 }), new Set());
  expect(due.map((t) => t.type)).toContain('pre_start');
});
```

Install Vitest in the client (`npm install -D vitest`) and add `"test": "vitest run"` to the scripts in `package.json`.

**Check:** `npm test` passes at least 8 tests for this file.

#### Step 4.7 — The notification engine

**Goal:** reminders appear as toasts and browser notifications.

**Your task**

- A `useNotificationEngine` hook that wakes every 30 seconds, calls the rules, and delivers anything new.
- Write each sent reminder to a per-day list in `localStorage`. That list stops repeats and feeds the bell.
- Respect quiet hours. Send the morning summary once.
- Ask for browser permission only when the user switches the option on.
- Two tabs: only one sends. Use a small "leader" key in `localStorage` that a tab renews every 10 seconds.
- Add the notification settings to the User model and the profile route.

**Check:** open two tabs; a reminder arrives once. Turn on quiet hours; nothing arrives.

**Watch out:** browsers only allow a permission prompt after a click. Asking on page load is blocked and annoys users.

---

### Phase 5 — Wallet, settings, hardening and tests (Week 5)

#### Step 5.1 — Money as whole numbers

**Goal:** tested functions to read and show money.

**Idea:** computers cannot store 0.1 exactly. `19.99 * 100` is `1998.9999999999998`. So store **cents as whole numbers** and convert only for display.

**Your task:** `parseMoney('1,234.50', 'LKR')` → `123450`, working on the text, never multiplying by 100. `formatMoney(123450, 'LKR')` using `Intl.NumberFormat`. Japanese yen has 0 decimal places — handle it. Write tests.

**Check:** `parseMoney('19.99')` is exactly `1999`. `parseMoney('abc')` is `null`, not `0`.

#### Step 5.2 — Expenses and budgets on the server

**Goal:** the wallet routes from Part 5.

**Your task**

- Models with `amount_cents` checked as an integer (`Number.isInteger`).
- Validate `date` with `isRealDate`.
- A category must belong to the user and be of kind `spend`.
- `/summary`: totals by aggregation, then join budgets in JavaScript.
- A spend category with expenses cannot be deleted.

**Check:** `amount_cents: 12.34` is refused. A second budget for the same category and month is refused with `400`.

#### Step 5.3 — Wallet page

**Goal:** totals, budget bars, the doughnut chart and the expense list.

**Your task:** `WalletContext` that loads one month. Month selector. Add, edit, delete expense. Set a budget inline. Bar colour by state: under, near (80% or more), over.

**Check:** add an expense; the total, the bar and the chart all change without a page reload.

#### Step 5.4 — Spending calendar and day filter

**Goal:** a month grid with each day's total; clicking a day filters the page.

**Idea:** the month's expenses are already in memory. Filtering by day is a calculation, not a new request.

**Your task:** build the grid. Keep `selectedDay` in state. Derive the day's list, the day's categories and the chart data with `useMemo`.

**Check:** the Network tab shows no request when you click a day.

#### Step 5.5 — Settings page

**Goal:** profile, photo, timezone, currency, notification settings, password.

**Your task**

- Shrink the photo in the browser with a `<canvas>` (about 256 px wide, JPEG) before upload.
- On the server accept only text that starts with `data:image/jpeg;base64,` or `data:image/png;base64,` and is under 200 KB.
- Offer the browser's timezone as the default.

**Check:** uploading a 5 MB photo saves an image under 200 KB.

#### Step 5.6 — Security pass

**Goal:** every line of the checklist in Part 7 is true.

**Your task:** go through Part 7 one line at a time. Fix what is missing. Run `npm audit` in both folders and update packages.

**Check:** you can tick every box, and you can explain each one in one sentence.

#### Step 5.7 — Server tests

**Goal:** automatic tests for the rules that must never break.

**Pattern**

```js
const res = await request(app)
  .get(`/api/tasks/${taskOfUserB}`)
  .set('Authorization', `Bearer ${tokenOfUserA}`);
expect(res.status).toBe(404);
```

**Your task:** install `vitest supertest mongodb-memory-server` as dev dependencies. Test at least: register and login, token rejected after password change, user A cannot touch user B's data, a bad schedule save does not erase the day.

**Check:** `npm test` passes, and it never touches your real database. (The first run downloads a small test copy of MongoDB, so it needs the internet once.)

#### Step 5.8 — Usable by everyone

**Goal:** the app works with a keyboard and on a phone.

**Your task:** every button reachable with Tab. Visible focus outline. Labels on every input. Layout works at 360 px wide. Never show meaning by colour alone — add a word ("Over").

**Check:** use the whole app for 5 minutes without touching the mouse.

---

### Phase 6 — Go live for free (Week 6)

The detail for each host is in Part 8. These steps give the order.

#### Step 6.1 — Make it ready

**Your task**

- Add `"engines": { "node": ">=24" }` to both `package.json` files.
- Server: the health route; a clear log line on start; `NODE_ENV=production` hides error details.
- Client: fill in `public/_redirects` and `public/_headers` (Part 8.4). They hold only a comment until now.
- Check that both `.env.example` files list every variable you now use.

**Check:** `npm ci && npm run build` works in a fresh copy of the repository (`git clone` into a new folder).

#### Step 6.2 — Database on Atlas → Part 8.2

#### Step 6.3 — Server on Render → Part 8.3

#### Step 6.4 — Client on Cloudflare Pages → Part 8.4

#### Step 6.5 — Test the live site → Part 8.5

#### Step 6.6 — Automatic checks (CI)

**Goal:** GitHub runs your tests on every push.

**Pattern**

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24 }
      - run: npm ci && npm test
        working-directory: server
      - run: npm ci && npm test && npm run build
        working-directory: client
```

**Check:** a green tick appears next to your commit on GitHub.

#### Step 6.7 — Backups → Part 8.7

#### Step 6.8 — A nicer address (optional) → Part 8.8

#### Step 6.9 — Finish

**Your task:** write the README yourself: what it is, screenshots, how to run it, what you learned. Go through the feature list in Part 2 on the live site and tick each one.

---

## 7. Security checklist

Each line comes from a real problem found in the old project.

**Accounts and tokens**

- [ ] Passwords are hashed with bcrypt. The hash is never sent to the client.
- [ ] `JWT_SECRET` is long and random, different on the live site, and not in Git.
- [ ] The token has a `type`, and the auth middleware checks it.
- [ ] Changing the password cancels old tokens (`tokenVersion`).
- [ ] "Wrong email" and "wrong password" give the same message.
- [ ] A wrong current password answers `400`, not `401`.

**Every request**

- [ ] `TRUST_PROXY` is right on the live server (`server/scripts/check-trust-proxy.js` says RIGHT), so rate limits count real users.
- [ ] Register has its own rate limit that counts successful requests too.
- [ ] JSON bodies are limited to 100 KB.
- [ ] CORS allows only your own website address.
- [ ] `helmet()` is on.

**Data**

- [ ] Every query for user data includes the owner (`user: req.user.id`).
- [ ] Updates use an allow-list of fields. `req.body` is never passed straight to the database.
- [ ] Updates pass `runValidators: true`.
- [ ] Every text field has a maximum length.
- [ ] Dates are checked as real dates. Times are stored as two digits.
- [ ] Money is a whole number of cents.
- [ ] Filters and ids from the query string are accepted only as plain text.
- [ ] Multi-step saves check everything before changing anything.
- [ ] Date ranges are limited (31 days for schedules, 365 for analytics).
- [ ] Lists have a maximum page size.
- [ ] The profile photo is small, checked, and not loaded on every request.

**Errors and logs**

- [ ] The client never receives a stack trace or a raw database message.
- [ ] Duplicate-key errors become a friendly `400`.

**Client**

- [ ] No secrets in `VITE_` variables.
- [ ] No `dangerouslySetInnerHTML`.
- [ ] A Content-Security-Policy header is set on the host (Part 8.4).

**Project**

- [ ] `.env` is in `.gitignore`. Only `.env.example` is committed.
- [ ] `npm audit` shows no high or critical problem in packages that run on the server or in the browser.

**Know the limit of this design:** the token is kept in `localStorage`, so a script injected into your page could read it. The Content-Security-Policy and never rendering raw HTML are what protect you. A stronger design (refresh token in an `httpOnly` cookie) is a good project after week 6.

---

## 8. Free hosting

### 8.1 The plan

| Part | Host | Free limits to know |
|---|---|---|
| Database | MongoDB Atlas, M0 cluster | 512 MB storage, no backups, 10 GB data transfer per 7 days |
| Server | Render, free web service | Sleeps after 15 minutes with no requests; about 1 minute to wake; 512 MB memory; 750 hours per month; 5 GB bandwidth per month |
| Client | Cloudflare Pages | 500 builds per month; bandwidth not counted |
| Address | `your-app.pages.dev` and `your-api.onrender.com` | Free, with HTTPS |

These limits come from articles written in 2026, not from the companies' own price pages. **Check each company's pricing page before you rely on a number.** Sources are listed in 8.9.

You need three free accounts: MongoDB Atlas, Render, Cloudflare. Sign up to Render and Cloudflare with your GitHub account.

### 8.2 Database — MongoDB Atlas

1. Create a project and a **free M0 cluster**. Pick the region closest to your Render region.
2. **Database Access** → add a user with a long random password. Give it "read and write to any database".
3. **Network Access** → add an IP address.
    - Simple: "Allow access from anywhere" (`0.0.0.0/0`). The long password is then your only lock.
    - Safer: add only the outbound IP addresses that Render shows for your service, if your dashboard lists them.
4. **Connect** → "Drivers" → copy the connection string.
5. Put your password in it and add the database name before the `?`:

```text
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/mapmyday?retryWrites=true&w=majority
```

**Check:** put this string in your local `server/.env` and start the server. It connects, and after you register a user, the `mapmyday` database appears in Atlas → Browse Collections.

**Watch out:** if the password has special characters (`@`, `/`, `#`), the address breaks. Use letters and numbers only.

### 8.3 Server — Render

In Render choose **New → Web Service** and connect your GitHub repository.

**Settings**

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm ci --omit=dev` |
| Start Command | `node src/server.js` |
| Instance Type | Free |
| Health Check Path | `/health` |

**Environment variables**

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `24` |
| `MONGODB_URI` | the Atlas string from 8.2 |
| `JWT_SECRET` | a new random value (command below) |
| `CORS_ORIGIN` | `https://your-app.pages.dev` (fill in after 8.4) |
| `TRUST_PROXY` | how many machines stand in front of the server: start with `3`, then measure (below) |

Do not set `PORT`. Render sets it, and your code already reads `process.env.PORT`.

Make a secret on your PC:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Check:** open `https://your-api.onrender.com/health`. The first load can take a minute.

**Check the rate limits:** in `server/`, run `node scripts/check-trust-proxy.js https://your-api.onrender.com`. It says whether `TRUST_PROXY` is too low, right or too high. Run it again if you change the host or add your own domain name.

### 8.4 Client — Cloudflare Pages

First add two files to `client/public/`.

`_redirects` — so a refresh on `/today` loads the app instead of a 404:

```text
/*  /index.html  200
```

`_headers` — security headers (put your real API address in `connect-src`):

```text
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://your-api.onrender.com; frame-ancestors 'none'
```

Then in Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**.

| Setting | Value |
|---|---|
| Root directory | `client` |
| Build command | `npm run build` |
| Build output directory | `dist` |

**Environment variables**

| Name | Value |
|---|---|
| `VITE_API_URL` | `https://your-api.onrender.com/api` |
| `NODE_VERSION` | `24` |

After the first deploy, copy the `pages.dev` address into Render's `CORS_ORIGIN` and let Render redeploy.

**Watch out:** `VITE_API_URL` is read when the site is **built**. If you change it, start a new deployment.

### 8.5 Test the live site

- [ ] Register and log in on the live address.
- [ ] Refresh on `/today` — the page loads (the `_redirects` file works).
- [ ] DevTools → Console shows no CORS error and no CSP error.
- [ ] DevTools → Network: requests go to `onrender.com`, with status `200`.
- [ ] Wait 20 minutes and open the site. The first request is slow, then works.
- [ ] Go through the whole feature list in Part 2.

### 8.6 The sleeping server

Render's free server sleeps after 15 quiet minutes. Two things make this painless:

1. **In the client (built in UI-15):** Login and Register call `/health` when they open. On every page, a wait of more than 5 seconds shows "Waking up the server. This can take up to a minute." The code is in `client/src/api/slowServer.js`. Keep the axios timeout at 70 seconds.
2. **A free ping:** create a monitor on UptimeRobot (free) that requests `/health` every 5–10 minutes. The server then rarely sleeps. One always-awake service uses about 744 of your 750 free hours, so run only one.

### 8.7 Backups

The free Atlas cluster has no backups. Make your own.

Install **MongoDB Database Tools** on your PC, then once a week:

```bash
mongodump --uri="YOUR_ATLAS_URI" --out=backup-2026-11-22
```

Restore with:

```bash
mongorestore --uri="YOUR_ATLAS_URI" backup-2026-11-22
```

**Watch out:** do not upload backups to a public repository or as artifacts of a public repository. They contain every user's data. Keep them on your PC or in a private place.

### 8.8 Address (domain)

The free addresses from 8.1 are enough to launch and to show in your CV.

If you want your own name later, these are free:

| Option | You get | Note |
|---|---|---|
| is-a.dev | `yourname.is-a.dev` | You ask with a pull request on GitHub |
| eu.org | `yourname.eu.org` | Approval can be slow |
| DigitalPlat FreeDomain | a free name on their endings | Run by a non-profit |
| GitHub Student Developer Pack | a `.me` name for one year | Only if you are a student |

Freenom (`.tk`, `.ml`) closed in 2023 — ignore old tutorials that use it.

To connect a name: Cloudflare Pages → your project → **Custom domains** → follow the DNS steps. Then add the new address to `CORS_ORIGIN` on Render.

### 8.9 Sources for the limits

- Render free tier 2026: https://agentdeals.dev/vendor/render
- Render pricing and the 15-minute sleep: https://livemy.app/blog/render-pricing
- Render bandwidth change: https://bex.co/blog/2026/07/09/render-april-2026-repricing-egress-cut-self-hosting-cost
- MongoDB Atlas free cluster limits (official): https://mongodb.com/docs/atlas/reference/free-shared-limitations/
- Hosting free tiers side by side: https://flaviocopes.com/hosting-free-tiers/
- Free domain options: https://domainoffer.net/blog/how-to-get-free-domain-name

---

## 9. Troubleshooting

| What you see | Likely cause | Fix |
|---|---|---|
| Console: "blocked by CORS policy" | The site's address is not in `CORS_ORIGIN` | Add the exact address, with `https://` and no `/` at the end. Redeploy the server |
| Server log: "MongoServerSelectionError" | Atlas does not allow the server's IP, or the password is wrong | Check Network Access and the password in the URI |
| Data appears in a database named `test` | No database name in the URI | Add `/mapmyday` before the `?` |
| Refresh on `/today` gives 404 | No SPA fallback | Add `public/_redirects` |
| First request fails after a break | The free server was asleep and the client gave up | Raise the axios timeout to 70000 and add the "waking up" message |
| Every request is `401` after deploy | `JWT_SECRET` changed, so old tokens are invalid | Log in again. This is expected |
| "Too many requests" for everyone | `TRUST_PROXY` is too low, so visitors share one counter | Measure it with `server/scripts/check-trust-proxy.js` and set it on the host |
| Client calls `localhost` on the live site | `VITE_API_URL` was not set when the site was built | Set it in Cloudflare and redeploy |
| Build fails on the host but works on your PC | Different Node version | Set `NODE_VERSION=24` on the host |
| `npm ci` fails on the host | `package-lock.json` is missing or out of date | Run `npm install` locally and commit the lock file |
| Aggregation returns nothing | The user id in `$match` is text, not an ObjectId | Wrap it: `new mongoose.Types.ObjectId(id)` |
| Console: "Refused to connect … Content Security Policy" | The API address is missing from `connect-src` | Fix `public/_headers` and redeploy |
