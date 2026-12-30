# MapMyDay File Structure

**What this is:** a map of every folder and file in the MapMyDay project, what goes in each one, and the guide step and week when you fill it.

**How to use it:** before you start a step in `01-PROJECT-GUIDE.md`, find the files for that step here (Part 4 lists them by week). Each code file already holds a three-line comment with the same information. You write the real code under that comment.

Project folder: `C:\Users\shashindu\Shashindu_projects\MapMyDay` (a clone of `github.com/shashindu007/MapMyDay`)

---

## 1. The whole tree

248 files today. The tree shows the ones you write. It leaves out the files that a tool makes (Part 5), and the single pages in `docs/bugs/` and `docs/design/`. Folders are listed first.

```text
MapMyDay/
|-- .github/
|   `-- workflows/
|       `-- README.md
|-- client/
|   |-- public/
|   |   |-- _headers
|   |   |-- _redirects
|   |   |-- favicon.svg
|   |   |-- robots.txt
|   |   `-- theme.js
|   |-- src/
|   |   |-- api/
|   |   |   |-- analytics.js
|   |   |   |-- auth.js
|   |   |   |-- categories.js
|   |   |   |-- client.js
|   |   |   |-- routines.js
|   |   |   |-- schedules.js
|   |   |   |-- slowServer.js
|   |   |   |-- slowServer.test.js
|   |   |   |-- tasks.js
|   |   |   `-- wallet.js
|   |   |-- components/
|   |   |   |-- common/
|   |   |   |   |-- AppShell.jsx
|   |   |   |   |-- BarList.jsx
|   |   |   |   |-- Button.jsx
|   |   |   |   |-- ChartCard.jsx
|   |   |   |   |-- ChartTable.jsx
|   |   |   |   |-- ConfirmDialog.jsx
|   |   |   |   |-- EditorDialog.jsx
|   |   |   |   |-- EmptyState.jsx
|   |   |   |   |-- Icon.jsx
|   |   |   |   |-- Input.jsx
|   |   |   |   |-- LoadError.jsx
|   |   |   |   |-- NotificationBell.jsx
|   |   |   |   |-- PageGuard.jsx
|   |   |   |   |-- PasswordInput.jsx
|   |   |   |   |-- ProtectedRoute.jsx
|   |   |   |   |-- RouteFocus.jsx
|   |   |   |   `-- Spinner.jsx
|   |   |   |-- course/
|   |   |   |   |-- Checkpoint.jsx
|   |   |   |   |-- Contours.jsx
|   |   |   |   |-- CourseMap.jsx
|   |   |   |   |-- DayPlan.jsx
|   |   |   |   |-- PunchCard.jsx
|   |   |   |   |-- Stamp.jsx
|   |   |   |   |-- StampBook.jsx
|   |   |   |   |-- StreakLine.jsx
|   |   |   |   |-- WeekLegs.jsx
|   |   |   |   |-- WeekRecap.jsx
|   |   |   |   `-- Welcome.jsx
|   |   |   |-- focus/
|   |   |   |   |-- FocusPanel.jsx
|   |   |   |   |-- FocusScene.jsx
|   |   |   |   `-- SaveLine.jsx
|   |   |   |-- insights/
|   |   |   |   `-- Report.jsx
|   |   |   |-- routines/
|   |   |   |   |-- RoutineCard.jsx
|   |   |   |   |-- RoutineForm.jsx
|   |   |   |   `-- RoutineLoop.jsx
|   |   |   |-- schedule/
|   |   |   |   |-- PlanRoute.jsx
|   |   |   |   `-- ScheduleEditor.jsx
|   |   |   |-- settings/
|   |   |   |   |-- PasswordPart.jsx
|   |   |   |   |-- PhotoField.jsx
|   |   |   |   |-- ProfilePart.jsx
|   |   |   |   |-- RegionPart.jsx
|   |   |   |   |-- RemindersPart.jsx
|   |   |   |   `-- Toggle.jsx
|   |   |   |-- tasks/
|   |   |   |   `-- TaskCard.jsx
|   |   |   `-- wallet/
|   |   |       |-- BudgetList.jsx
|   |   |       |-- ExpenseForm.jsx
|   |   |       |-- ExpenseList.jsx
|   |   |       |-- MonthTotal.jsx
|   |   |       |-- SpendBars.jsx
|   |   |       `-- SpendingCalendar.jsx
|   |   |-- context/
|   |   |   |-- AuthContext.jsx
|   |   |   |-- FocusContext.jsx
|   |   |   |-- NotificationContext.jsx
|   |   |   |-- RoutineContext.jsx
|   |   |   |-- ScheduleContext.jsx
|   |   |   |-- ScheduleEditorContext.jsx
|   |   |   |-- TaskContext.jsx
|   |   |   |-- ThemeContext.jsx
|   |   |   |-- ToastContext.jsx
|   |   |   `-- WalletContext.jsx
|   |   |-- hooks/
|   |   |   |-- useAuthForm.js
|   |   |   |-- useCalendarKeys.js
|   |   |   |-- useChartColors.js
|   |   |   |-- useFocusEngine.js
|   |   |   |-- useNotificationEngine.js
|   |   |   |-- useSettingsForm.js
|   |   |   |-- useSlowServer.js
|   |   |   |-- useStreak.js
|   |   |   |-- useTodayItems.js
|   |   |   `-- useUndo.js
|   |   |-- pages/
|   |   |   |-- Analytics.jsx
|   |   |   |-- Dashboard.jsx
|   |   |   |-- FocusMetrics.jsx
|   |   |   |-- Insights.jsx
|   |   |   |-- Login.jsx
|   |   |   |-- Register.jsx
|   |   |   |-- Routines.jsx
|   |   |   |-- Settings.jsx
|   |   |   |-- Tasks.jsx
|   |   |   |-- Today.jsx
|   |   |   |-- Wallet.jsx
|   |   |   `-- Week.jsx
|   |   |-- styles/
|   |   |   |-- base.css
|   |   |   |-- course.css
|   |   |   `-- tokens.css
|   |   `-- utils/
|   |       |-- contours.js
|   |       |-- course.js
|   |       |-- course.test.js
|   |       |-- dates.js
|   |       |-- dates.test.js
|   |       |-- dayItems.js
|   |       |-- dayItems.test.js
|   |       |-- focus.js
|   |       |-- focusTimer.js
|   |       |-- focusTimer.test.js
|   |       |-- image.js
|   |       |-- image.test.js
|   |       |-- insights.js
|   |       |-- insights.test.js
|   |       |-- intl.js
|   |       |-- intl.test.js
|   |       |-- money.js
|   |       |-- money.test.js
|   |       |-- notificationRules.js
|   |       |-- notificationRules.test.js
|   |       |-- pages.js
|   |       |-- planner.js
|   |       |-- planner.test.js
|   |       |-- recap.js
|   |       |-- recap.test.js
|   |       |-- routines.js
|   |       |-- routines.test.js
|   |       |-- streak.js
|   |       |-- streak.test.js
|   |       |-- storage.js
|   |       |-- taskGroups.js
|   |       |-- taskGroups.test.js
|   |       |-- taskLists.js
|   |       |-- taskLists.test.js
|   |       |-- walletSummary.js
|   |       `-- walletSummary.test.js
|   `-- .env.example
|-- docs/
|   |-- 01-PROJECT-GUIDE.md
|   |-- 02-LEARNING-AREAS.md
|   |-- 03-SIX-WEEK-PLAN.md
|   |-- FILE-STRUCTURE.md
|   |-- HOW-TO-RUN.md
|   |-- LEARNING-LOG.md
|   |-- MapMyDay-Learning-and-6-Week-Plan.pdf
|   `-- MapMyDay-Rebuild-Guide.pdf
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |   |-- db.js
|   |   |   `-- env.js
|   |   |-- controllers/
|   |   |   |-- analyticsController.js
|   |   |   |-- authController.js
|   |   |   |-- categoryController.js
|   |   |   |-- routineController.js
|   |   |   |-- scheduleController.js
|   |   |   |-- taskController.js
|   |   |   `-- walletController.js
|   |   |-- middleware/
|   |   |   |-- auth.js
|   |   |   |-- errorHandler.js
|   |   |   |-- rateLimit.js
|   |   |   `-- validate.js
|   |   |-- models/
|   |   |   |-- Budget.js
|   |   |   |-- Category.js
|   |   |   |-- Expense.js
|   |   |   |-- FocusSession.js
|   |   |   |-- RoutineInstance.js
|   |   |   |-- RoutineTemplate.js
|   |   |   |-- ScheduleTask.js
|   |   |   |-- Task.js
|   |   |   `-- User.js
|   |   |-- routes/
|   |   |   |-- analyticsRoutes.js
|   |   |   |-- authRoutes.js
|   |   |   |-- categoryRoutes.js
|   |   |   |-- routineRoutes.js
|   |   |   |-- scheduleRoutes.js
|   |   |   |-- taskRoutes.js
|   |   |   `-- walletRoutes.js
|   |   |-- services/
|   |   |   |-- routineService.js
|   |   |   |-- scheduleService.js
|   |   |   |-- statsService.js
|   |   |   `-- walletService.js
|   |   |-- utils/
|   |   |   |-- AppError.js
|   |   |   |-- dates.js
|   |   |   |-- colors.js
|   |   |   |-- inTurn.js
|   |   |   |-- photo.js
|   |   |   |-- status.js
|   |   |   `-- time.js
|   |   |-- app.js
|   |   `-- server.js
|   |-- scripts/
|   |   `-- check-trust-proxy.js
|   |-- tests/
|   |   |-- analytics.test.js
|   |   |-- auth.test.js
|   |   |-- helpers.js
|   |   |-- limits.test.js
|   |   |-- ownership.test.js
|   |   |-- schedule.test.js
|   |   |-- security.test.js
|   |   |-- tasks.test.js
|   |   |-- utils.test.js
|   |   |-- wallet.test.js
|   |   `-- README.md
|   |-- vitest.config.mjs
|   `-- .env.example
|-- .gitignore
`-- README.md
```

## 2. What each folder is for

| Folder | Purpose |
|---|---|
| `.github/workflows/` | GitHub Actions workflow files. |
| `docs/` | Guides, PDFs and your learning log. |
| `server/` | The API: Node.js, Express and MongoDB. |
| `server/scripts/` | Small tools you run by hand. The server never loads them. |
| `server/tests/` | Automatic API tests (supertest). |
| `server/src/` | All server code. |
| `server/src/config/` | Reads settings and connects to the database. |
| `server/src/middleware/` | Functions that run before a route: auth, validation, limits, errors. |
| `server/src/models/` | Mongoose schemas: the shape, limits and indexes of the data. |
| `server/src/controllers/` | Read the request, call a service or model, send the response. |
| `server/src/services/` | The rules of the app that touch more than one model. Never use req or res here. |
| `server/src/routes/` | Connect each URL to its middleware and controller. |
| `server/src/utils/` | Small helpers used everywhere. |
| `client/` | The website: React built with Vite. |
| `client/public/` | Files copied to the live site as they are. |
| `client/src/` | All client code. |
| `client/src/api/` | One file per server module. Only these files call axios. |
| `client/src/context/` | Shared data for many pages. |
| `client/src/hooks/` | Custom hooks: logic shared by several components. |
| `client/src/pages/` | One component per route (address). |
| `client/src/components/` | Reusable pieces of the screen. |
| `client/src/components/common/` | Pieces used on many pages. |
| `client/src/components/tasks/` | Task and slot cards. |
| `client/src/components/routines/` | The cards and the form of the Routines page. |
| `client/src/components/schedule/` | The day planner. |
| `client/src/components/settings/` | The four parts of the Settings page. |
| `client/src/components/focus/` | The focus timer: the panel on Today and the full-screen page. |
| `client/src/components/insights/` | What both tabs of Insights share. |
| `client/src/components/wallet/` | Wallet-only pieces. |
| `client/src/utils/` | Pure functions with no React and no network. Easy to test. |
| `client/src/styles/` | Design tokens and page-wide CSS. |

**Where does new code go?** A rule about the data ("slots cannot overlap") goes in a **service**. Reading the request and sending the response goes in a **controller**. A calculation with no React and no network goes in **client/src/utils**. Logic that two components share goes in a **hook**.

## 3. Every file

**Step** is the step in `01-PROJECT-GUIDE.md`. **Week** is the week in `03-SIX-WEEK-PLAN.md`.

### Project root

| File | What goes in it | Step | Week |
|---|---|---|---|
| `.gitignore` | Keeps node_modules, every .env file (only .env.example is committed), dist and backups out of Git. | 1.1, 5.6 | 1, 5 |
| `README.md` | Short project intro. You rewrite it in your own words. | 6.9 | 6 |

### `.github/workflows/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `README.md` | Placeholder. You create ci.yml in this folder. | 6.6 | 6 |

### `docs/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `01-PROJECT-GUIDE.md` | How to build each part: features, architecture, data model, API, 51 steps, hosting. | — | — |
| `02-LEARNING-AREAS.md` | The 29 topics to learn, with exercises and self-check questions. | — | — |
| `03-SIX-WEEK-PLAN.md` | What to do each day from 12 October to 22 November 2026. | — | — |
| `FILE-STRUCTURE.md` | This file: every folder and file, and when you fill it. | — | — |
| `LEARNING-LOG.md` | Your notes: three lines a day, and the Sunday review. | — | — |
| `MapMyDay-Learning-and-6-Week-Plan.pdf` | PDF of the plan and the learning areas. | — | — |
| `MapMyDay-Rebuild-Guide.pdf` | PDF of the project guide. | — | — |

### `server/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `.env.example` | Names of the server's environment variables, with fake values. Copy to .env. | 1.1, 1.3, 1.4, 5.6, 6.1 | 1, 5, 6 |
| `vitest.config.mjs` | Vitest settings for the server tests: Node, one process per test file, time for the first MongoDB start. | 5.7 | 5 |

### `server/scripts/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `check-trust-proxy.js` | Asks the live API whether TRUST_PROXY is too low, right or too high. | BUG-002 | – |

### `server/tests/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `README.md` | How to run the server tests, and what each test file covers. | 5.7, 6.1 | 5, 6 |
| `helpers.js` | Shared by every test file: test settings, a throwaway MongoDB in memory, supertest, makeUser(). | 5.7, 6.1 | 5, 6 |
| `auth.test.js` | Register, login, the login guard (token type, secret, expiry, tokenVersion), change password, logout, profile, photo. | 5.7 | 5 |
| `ownership.test.js` | User B gets 404 on every one of user A's items, sees none of A's data, and the owner always comes from the token. | 5.7 | 5 |
| `schedule.test.js` | Saving a whole day; a bad save never erases the day; moving one slot; ranges; routines and slots stay in step; colours and lengths of routine steps. | 5.7, UI-10 | 5 |
| `security.test.js` | The guide Part 7 checklist: body size, CORS, helmet, input rules, list limits, clean errors, start-up settings. | 5.7 | 5 |
| `limits.test.js` | The rate limits really count (they are off in the other test files). | 5.7 | 5 |
| `wallet.test.js` | Exact month totals and budget states, category and budget rules, a focus session counted once. | 5.7 | 5 |
| `analytics.test.js` | Far years are refused quickly, the edge years and ordinary reports still work. Routine steps without a time, and whole weeks of focus. | BUG-001, UI-12, UI-14 | – |
| `tasks.test.js` | The task lists the Tasks page asks for: open tasks of any day, finished tasks by finishing day. | UI-09 | – |
| `utils.test.js` | The small helpers with no database: dates, times, overlaps, routine days, budget states, photo check, statuses. | 5.7 | 5 |

### `server/src/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `app.js` | Builds the Express app: safety middleware, routes, then the error handlers. Exports app. No app.listen() here. Only PUT /api/auth/profile-photo may send up to 300 KB. | 1.2, 1.4, 1.5, 5.5 | 1, 5 |
| `server.js` | Starts the app: loads .env, connects to MongoDB, then calls app.listen(). Clear log line on start. | 1.2, 1.3, 6.1 | 1, 6 |

### `server/src/config/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `db.js` | Connects to MongoDB with Mongoose. | 1.3 | 1 |
| `env.js` | Reads every environment variable once. Stops the server with a clear message when a required one is missing, JWT_SECRET is shorter than 32 characters or the example text, or CORS is *. Warns when the live server has no CORS_ORIGIN. | 1.3, 5.6, 6.1 | 1, 5, 6 |

### `server/src/middleware/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `auth.js` | Reads the Bearer token, checks it (type and tokenVersion), and puts the user on req.user. | 1.8 | 1 |
| `errorHandler.js` | notFound (404) and the final error handler that turns any error into clean JSON: friendly duplicate, field and too-large messages, never Mongoose's own text, and every 5xx hidden. | 1.5, 5.6, 6.1 | 1, 5, 6 |
| `rateLimit.js` | The general /api rate limit and the stricter register and login limits. Counts nothing when NODE_ENV is test. | 1.4, 1.9, 5.7 | 1, 5 |
| `validate.js` | Collects express-validator errors and answers 400 with a list of fields. | 1.9 | 1 |

### `server/src/models/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `Budget.js` | Monthly budget per spend category. Unique index { user, period, category }. | 5.2 | 5 |
| `Category.js` | Category schema with kind 'task' or 'spend'. Unique index { user, kind, name }. | 2.6 | 2 |
| `Expense.js` | One expense. amount_cents is a whole number. | 5.2 | 5 |
| `FocusSession.js` | One finished focus session. | 4.2 | 4 |
| `RoutineInstance.js` | One day's copy of a routine. Unique index { user, template, date }. | 3.5, 5.6 | 3, 5 |
| `RoutineTemplate.js` | Routine with recurrence and embedded items. | 3.4 | 3 |
| `ScheduleTask.js` | One time slot on one day. Unique index { user, scheduled_date, slot_start_time }. | 3.2, 5.6 | 3, 5 |
| `Task.js` | Task schema: title, status, priority, scheduled_date, scheduled_time, durations, completed_at. | 2.7 | 2 |
| `User.js` | User schema: email, passwordHash (select: false), name, timezone, currency, tokenVersion, notification settings, profile photo (profile_image, select: false) and photo_updated_at. | 1.6, 1.10, 4.7, 5.2, 5.5, 5.6 | 1, 4, 5 |

### `server/src/controllers/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `analyticsController.js` | Summary, daily, weekly, monthly, trends, time management, focus sessions (at most 1,000 per answer). | 4.2, 4.4, 5.6 | 4, 5 |
| `authController.js` | register, login, me, updateProfile (incl. notification settings and currency), changePassword, logout, getPhoto, savePhoto, deletePhoto. | 1.7, 1.8, 1.10, 4.7, 5.5, 5.6 | 1, 4, 5 |
| `categoryController.js` | Category CRUD. The owner is always part of the query. Refuse deleting a spend category that has expenses. At most 100 of each kind. | 2.6, 5.2, 5.6 | 2, 5 |
| `routineController.js` | Routine templates (at most 50), daily instances, item complete and skip. | 3.4, 3.5, 3.6, 5.6 | 3, 5 |
| `scheduleController.js` | Reads requests for slots and calls scheduleService. A slot status change also updates its routine item. | 3.3, 3.6 | 3 |
| `taskController.js` | Task CRUD, status changes, filters, bulk delete. | 2.7 | 2 |
| `walletController.js` | Expenses (at most 1,000 a month), budgets, month summary, today's spend. | 5.2, 5.6 | 5 |

### `server/src/services/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `routineService.js` | matchesRecurrence, ensureDailyInstances (upsert), and keeping routine items and slots in step. | 3.5, 3.6, 5.6 | 3, 5 |
| `scheduleService.js` | normalizeSlots (pad, end after start, no overlap) and replaceDay: check everything (times, overlaps, then every schema rule) first, then write. | 3.2, 5.6 | 3, 5 |
| `statsService.js` | Aggregation pipelines that calculate statistics when asked. | 4.3, 4.4, UI-12, UI-14 | 4 |
| `walletService.js` | Month summary: totals by aggregation, joined with budgets. | 5.2 | 5 |

### `server/src/routes/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `analyticsRoutes.js` | /api/analytics routes. | 4.2, 4.4, 5.6 | 4, 5 |
| `authRoutes.js` | /api/auth routes with their limiters and validation rules. | 1.7, 1.9, 1.10, 4.7, 5.5 | 1, 4, 5 |
| `categoryRoutes.js` | /api/categories routes. | 2.6 | 2 |
| `routineRoutes.js` | /api/routines routes. | 3.4, 3.5 | 3 |
| `scheduleRoutes.js` | /api/schedules routes. | 3.3, 5.6 | 3, 5 |
| `taskRoutes.js` | /api/tasks routes. | 2.7, 5.6 | 2, 5 |
| `walletRoutes.js` | /api/wallet routes. | 5.2 | 5 |

### `server/src/utils/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `AppError.js` | An Error with an HTTP status, so any code can throw a clean 4xx. | 1.5 | 1 |
| `colors.js` | What a colour must look like, and the colour a new routine or category gets. | UI-10 | – |
| `photo.js` | photoProblem: a profile photo must be a JPEG or PNG data URL under 200 KB whose first bytes really are that image. | 5.5 | 5 |
| `dates.js` | userToday(timeZone), isRealDate, addDays, monthRange. | 3.1 | 3 |
| `inTurn.js` | inTurn, oneAtATime: one user's schedule requests run one after another, never mixed. | BUG-004 | – |
| `status.js` | Translate statuses between slots ('missed') and routine items ('skipped'). | 3.6 | 3 |
| `time.js` | toMinutes('09:30') and padTime('9:5') -> '09:05'. | 3.1 | 3 |

### `client/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `.env.example` | VITE_API_URL with a local value. Copy to .env. Never put a secret here: VITE_ values are public. | 2.1, 6.1 | 2, 6 |

### `client/public/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `_headers` | Security headers for the live site, including the Content-Security-Policy. Its connect-src must name the real API address. | 6.1 | 6 |
| `_redirects` | Cloudflare Pages rule that sends every address to index.html. | 6.1 | 6 |
| `favicon.svg` | The logo in the browser tab. | UI-02 | - |
| `robots.txt` | Tells search engines that they may read the site. | UI-16 | - |
| `theme.js` | Sets light or dark before the first paint. | UI-01 | - |

### `client/src/api/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `analytics.js` | Analytics and focus-session requests. | 4.2, 4.5 | 4 |
| `auth.js` | register, login, me, updateProfile, changePassword, logout, and the profile photo calls. | 2.4, 5.5 | 2, 5 |
| `categories.js` | Category requests. | 2.6 | 2 |
| `client.js` | The one axios instance: baseURL, 70 s timeout, adds the token, handles 401, turns every error into words, and wakes the sleeping server (Part 8.6). | 2.3, 6.5, UI-15 | 2, 6 |
| `routines.js` | Routine requests. | 3.4 | 3 |
| `schedules.js` | Schedule requests. | 3.3 | 3 |
| `slowServer.js` | Knows when the user has waited 5 seconds for an answer, and which words explain it. | 6.5, UI-15 | 6 |
| `tasks.js` | Task requests. | 2.8 | 2 |
| `wallet.js` | Expense, budget and summary requests. | 5.3 | 5 |

### `client/src/context/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `AuthContext.jsx` | user, loading, login, register, logout, updateProfile, savePhoto, removePhoto, changePassword. Starts with the saved user, and checks the token with /auth/me at the same time. | 2.4, 5.5, UI-15 | 2, 5 |
| `FocusContext.jsx` | Mounts useFocusEngine once, above the routes. | 4.1 | 4 |
| `NotificationContext.jsx` | Mounts useNotificationEngine once, above the routes. | 4.7 | 4 |
| `RoutineContext.jsx` | Routine templates and daily instances. | 3.4, 3.5 | 3 |
| `ScheduleContext.jsx` | Cache of slots by date: scheduleByDate['2026-10-26']. | 3.3 | 3 |
| `ScheduleEditorContext.jsx` | openEditor(date) from any page. | 3.3 | 3 |
| `TaskContext.jsx` | The task lists (today's, and the Tasks page's) and the functions that change them. | 2.8 | 2 |
| `ThemeContext.jsx` | Light and dark theme: sets data-theme on <html> and remembers the choice. | 2.2 | 2 |
| `ToastContext.jsx` | pushToast(message, tone) and the toast list on screen, each with a mark (✓ ! i) so the colour is never the only sign. The note about a slow server is here too. After a button in a message, the keyboard focus goes back to where it was. | 2.9, 5.8, UI-15, UI-16 | 2, 5 |
| `WalletContext.jsx` | One month of expenses, budgets and the summary. | 5.3 | 5 |

### `client/src/hooks/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `useAuthForm.js` | What Login and Register share: sending once, error messages, and the focus on the box to change. | UI-06 | - |
| `useCalendarKeys.js` | Keyboard moves for a month calendar: one Tab stop, arrow keys between days (roving tabindex). Used by the Dashboard and the Wallet. | 5.4, 5.8 | 5 |
| `useChartColors.js` | The theme's colours for Chart.js, read again when the theme changes, and the options every chart shares. | 4.5, UI-14 | 4 |
| `useFocusEngine.js` | Focus timer state: idle, running, paused, done. Saved to localStorage. | 4.1, 4.2 | 4 |
| `useNotificationEngine.js` | Wakes every 30 s, asks notificationRules what is due, delivers it once. | 4.7 | 4 |
| `useSettingsForm.js` | What the forms of Settings share: one save at a time, error messages, and where the focus goes. | UI-15 | - |
| `useSlowServer.js` | The words to show when the user waits long for the server. | UI-15 | - |
| `useStreak.js` | Loads the last year of days for the streak and the stamps, and the switch that hides both. | UI-12 | - |
| `useTodayItems.js` | Joins slots, tasks and routine items for today into one list. Also useNowMinutes. | 3.7, UI-07 | 3 |
| `useUndo.js` | A message with an Undo button, which offers to try again if the Undo fails. | UI-13 | - |

### `client/src/pages/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `Analytics.jsx` | The Plans tab of Insights: all-time numbers, plans per day, best hours, time planned and spent. | 4.5, UI-14 | 4 |
| `Dashboard.jsx` | The Calendar page: a month with a mark on each day, the plan of the chosen day, tasks of the next 7 days. | 3.8, 5.8, UI-07 | 3, 5 |
| `FocusMetrics.jsx` | The Focus tab of Insights: focus totals, per day, per week, by category. | 4.5, UI-14 | 4 |
| `Insights.jsx` | The frame around both tabs: the title, the tabs, and how many days to show. | UI-14 | - |
| `Login.jsx` | Login form. | 2.4, UI-06 | 2 |
| `Register.jsx` | Register form. | 2.4, UI-06 | 2 |
| `Routines.jsx` | The list of routines: on, off, edit, delete. | 3.4, 5.8, UI-10 | 3, 5 |
| `Settings.jsx` | The frame of the four parts: the title, the small menu, and what is not saved yet. | 4.7, 5.5, UI-15 | 4, 5 |
| `Tasks.jsx` | The To do, Done and All tabs: search, filters, complete and move to today with Undo, delete (confirm dialog, then a toast). | 2.8, 2.9, UI-09 | 2 |
| `Today.jsx` | Happening Now, Needs Review, Up next, Done today. Plus the focus panel and today's spending. | 3.7, 4.1, 5.5 | 3, 4, 5 |
| `Wallet.jsx` | The month in one sentence, quick add, spending calendar, where it went, budgets, expenses. | 5.3, 5.4, UI-13 | 5 |
| `Week.jsx` | The weekly recap, the seven days with one open, and the stamp book. | 3.8, 4.5, UI-08, UI-12 | 3, 4 |

### `client/src/components/common/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `AppShell.jsx` | Top bar: skip link, links, date, New task (opens the schedule editor), bell, user menu, mobile menu (Escape closes it). | 2.5, 3.3, 4.7, 5.8 | 2, 3, 4, 5 |
| `BarList.jsx` | Amounts as a list: a name, the amount in words, and one or two bars. | UI-13, UI-14 | - |
| `Button.jsx` | A button that uses only theme variables. | 2.2 | 2 |
| `ChartCard.jsx` | One chart in a card: a title that says the result, empty state, the chart (its canvas named with a summary), and the numbers as a table. Also StatTile. | 4.5, 5.8, UI-14 | 4, 5 |
| `ChartTable.jsx` | The numbers of a chart as a table, closed until asked for. Without Chart.js, so the Wallet can use it too. | UI-13 | - |
| `ConfirmDialog.jsx` | 'Are you sure?' dialog. Closes on Escape and returns focus. | 2.9 | 2 |
| `EditorDialog.jsx` | The panel of the day planner and the routine form. Asks before typed work is thrown away. | UI-10 | - |
| `EmptyState.jsx` | A page with nothing in it yet: a small map, one sentence, and one next step. | UI-15 | - |
| `Icon.jsx` | Our own icons and the logo. | UI-02 | - |
| `Input.jsx` | A labelled input that uses only theme variables. It can have a button at its end. | 2.2, UI-06 | 2 |
| `LoadError.jsx` | Something could not be loaded: why, what is still safe, and Try again. | UI-15 | - |
| `NotificationBell.jsx` | Bell with today's sent reminders and what is coming up. | 4.7 | 4 |
| `PageGuard.jsx` | Catches a page that breaks, so the menu and the other pages stay. | UI-15 | - |
| `PasswordInput.jsx` | A password box with a Show button inside. | UI-06 | - |
| `ProtectedRoute.jsx` | The page when logged in, otherwise redirect to /login. | 2.5, UI-15 | 2 |
| `RouteFocus.jsx` | On every page change: the tab's title says the page, and the focus goes to the page's h1 (or stays on a tab of Insights). | 5.8, UI-14 | 5 |
| `Spinner.jsx` | The compass needle while something loads, and empty panels that keep the room of the content. After 5 seconds it says why it takes long. | 2.5, 6.5, UI-15 | 2, 6 |

### `client/src/components/tasks/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `TaskCard.jsx` | One task or slot card with its buttons. | 2.8, 3.7 | 2, 3 |

### `client/src/components/routines/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `RoutineCard.jsx` | One routine: its loop, the days it runs, and all its steps. | UI-10 | - |
| `RoutineForm.jsx` | Create or edit a routine: name, colour, days and steps. | 3.4, UI-10 | 3 |
| `RoutineLoop.jsx` | A routine as a round route with a checkpoint for each step. | UI-10 | - |

### `client/src/components/schedule/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `PlanRoute.jsx` | The day while it is being planned, as a route or (on phones) a strip. | UI-10 | - |
| `ScheduleEditor.jsx` | The day planner. Marks what cannot be saved while the user types. Opens with the focus on its title. | 3.3, 5.8, UI-10 | 3, 5 |

### `client/src/components/settings/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `PasswordPart.jsx` | Change the password. Other devices are logged out. | 5.5, UI-15 | 5 |
| `PhotoField.jsx` | The profile photo: shown, changed (made small in the browser first) and removed. | 5.5, UI-15 | 5 |
| `ProfilePart.jsx` | Photo, name, email, bio, phone, location, and the switch for the streak. | 5.5, UI-12, UI-15 | 5 |
| `RegionPart.jsx` | The timezone, and the currency of the Wallet. | 5.5, UI-15 | 5 |
| `RemindersPart.jsx` | Which reminders, the morning summary, quiet hours, and browser notifications (asks for permission on switch-on). | 4.7, UI-15 | 4 |
| `Toggle.jsx` | An on/off switch with a label. | 4.7, UI-15 | 4 |

### `client/src/components/focus/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `FocusPanel.jsx` | Timer controls on Today: duration, start, pause, resume, finish, discard. Opens the focus screen. | 4.1, UI-11 | 4 |
| `FocusScene.jsx` | The page /focus: the timer on the whole screen as a route with a runner, then the end and a break. | UI-11 | - |
| `SaveLine.jsx` | The line that says if a finished session is saved. | 4.2, UI-11 | 4 |

### `client/src/components/insights/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `Report.jsx` | Loads the numbers of one tab: only the newest answer counts, and the page always says which days it shows. | UI-14 | - |

### `client/src/components/wallet/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `BudgetList.jsx` | One row per spend category: spent, budget, a bar by state; the budget set inline; add and delete spend categories. | 5.3, UI-13 | 5 |
| `ExpenseForm.jsx` | Quick add in one line, with day and note behind "More"; or the form to edit one expense. | 5.3, UI-13 | 5 |
| `ExpenseList.jsx` | The month's expenses by day, with edit in place, and delete with Undo. | 5.3, UI-13 | 5 |
| `MonthTotal.jsx` | The month in one sentence and one bar, with numbers that add up. | UI-13 | - |
| `SpendBars.jsx` | Where it went: one bar for each category, the biggest first, and a table. | UI-13 | - |
| `SpendingCalendar.jsx` | Month grid with each day's spend. Clicking a day filters the page. | 5.4, 5.8 | 5 |

### `client/src/components/course/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `Checkpoint.jsx` | The mark of one checkpoint: later, now, done, missed or to answer. Also for one day of the week. | UI-05, UI-08 | - |
| `Contours.jsx` | The contour lines behind a panel, drawn from a date. | UI-05 | - |
| `CourseMap.jsx` | The day as a route with "you are here". | UI-05 | - |
| `DayPlan.jsx` | The plan of one day as a list, on Week and Calendar. | UI-07 | - |
| `PunchCard.jsx` | Today's card: one box for each item, punched when it is done. A full card gets a stamp. | UI-05, UI-12 | - |
| `Stamp.jsx` | The stamp of one finished day: the small map of that date. | UI-12 | - |
| `StampBook.jsx` | The streak and the stamps of the last 12 weeks, on the Week page. | UI-12 | - |
| `StreakLine.jsx` | "12 days on course" and one kind sentence. | UI-12 | - |
| `WeekLegs.jsx` | The week as seven legs of a route. Each day is a button. | UI-08 | - |
| `WeekRecap.jsx` | The recap on the Week page: time, focus, best day and one sentence. | UI-08 | - |
| `Welcome.jsx` | Around Login and Register: a map that says what the app does. | UI-06 | - |

### `client/src/utils/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `dates.js` | toYmd(date) in local time, and other date helpers for the browser. Also monthGrid, stepDay and dayParts for the calendars, formatMonth, deviceTimezone and timezoneList. | 3.1, 5.4, 5.5, 5.8, UI-16 | 3, 5 |
| `dayItems.js` | What is on a day and how it is counted, for Today, Week and Calendar: joinDay, dayOf, bucketDayItems, summarizeDay, openItems. Also slotForSave. Pure functions. | 3.7, UI-07 | 3 |
| `focus.js` | Puts the keyboard focus on the title when the button that had it is gone. | UI-15 | - |
| `focusTimer.js` | The focus timer's rules: start, pause, resume, finish, time left, breaks, how long to focus on a slot. Pure functions. | 4.1, UI-11 | 4 |
| `image.js` | shrinkPhoto: draws a chosen photo again on a canvas, 256 px, as a JPEG under 200 KB. fitSize is pure. | 5.5 | 5 |
| `insights.js` | Which days the line shows, and the sentence over each chart, or none if the data is not enough. Pure functions. | UI-14 | - |
| `intl.js` | The browser's own tools for dates and numbers, each made once and then kept. Making one is slow. | UI-16 | - |
| `contours.js` | Contour lines for a seed text, as SVG paths. | UI-05, UI-16 | - |
| `course.js` | The day as a course: checkpoints in order, where you are, punch patterns. | UI-05 | - |
| `planner.js` | The rules of the day planner: which rows cannot be saved, the free time, where a new row starts. Pure functions. | UI-10 | - |
| `routines.js` | How a routine is shown: its colour, its days in words, its round route. Pure functions. | UI-10 | - |
| `recap.js` | The rules of the weekly recap: which week, the best day, the sentence. Pure functions. | UI-08 | - |
| `streak.js` | The rules of the streak, its words, and which days get a stamp. Pure functions. | UI-12 | - |
| `money.js` | parseMoney and formatMoney with whole-number cents. Also readAmount for forms and formatMoneyShort for calendar cells; CURRENCIES and currencyName. | 5.1, 5.3, 5.4, 5.5 | 5 |
| `notificationRules.js` | collectDueTriggers: which reminders are due now. A pure function. | 4.6 | 4 |
| `pages.js` | The name of each page, for the browser tab and for a page that could not be opened. | 5.8, UI-15 | 5 |
| `storage.js` | Safe localStorage read and write (try/catch, per-user keys). Also the offline session queue and sent-reminder list. | 4.1, 4.2, 4.7 | 4 |
| `taskGroups.js` | The three tabs of the Tasks page and the groups inside each. Pure functions. | UI-09 | - |
| `taskLists.js` | Today's tasks and the Tasks page's tasks, and how a change reaches both. Pure functions. | BUG-008 | - |
| `walletSummary.js` | summarizeMonth (totals, one row per category, budget state), monthBar, groupByDay, shiftMonth, inMonth, totalsByDay, spendLevel. Pure functions. | 5.3, 5.4, UI-13 | 5 |

### `client/src/styles/`

| File | What goes in it | Step | Week |
|---|---|---|---|
| `base.css` | Page-wide rules that use the tokens: focus outlines, the skip link, toasts. | 2.2, 5.8 | 2, 5 |
| `course.css` | The Today page, the Week page, the streak and the stamps. | UI-05, UI-08, UI-12 | - |
| `tokens.css` | Colour, spacing, font and motion variables, with a [data-theme=dark] set. | 2.2, UI-01 | 2 |

## 4. Files to fill, week by week

A file can appear in more than one week when a later step adds to it.

### Week 1 — Server and accounts

**Server**

- `server/.env.example`
- `server/src/app.js`
- `server/src/server.js`
- `server/src/config/db.js`
- `server/src/config/env.js`
- `server/src/controllers/authController.js`
- `server/src/middleware/auth.js`
- `server/src/middleware/errorHandler.js`
- `server/src/middleware/rateLimit.js`
- `server/src/middleware/validate.js`
- `server/src/models/User.js`
- `server/src/routes/authRoutes.js`
- `server/src/utils/AppError.js`

**Project**

- `.gitignore`

**Created this week**

- `server/package.json, server/package-lock.json` — npm init and npm install
- `server/node_modules/` — npm install
- `server/.env` — You copy .env.example

### Week 2 — React app, tasks and categories

**Server**

- `server/src/controllers/categoryController.js`
- `server/src/controllers/taskController.js`
- `server/src/models/Category.js`
- `server/src/models/Task.js`
- `server/src/routes/categoryRoutes.js`
- `server/src/routes/taskRoutes.js`

**Client**

- `client/.env.example`
- `client/src/api/auth.js`
- `client/src/api/categories.js`
- `client/src/api/client.js`
- `client/src/api/tasks.js`
- `client/src/context/AuthContext.jsx`
- `client/src/context/TaskContext.jsx`
- `client/src/context/ThemeContext.jsx`
- `client/src/context/ToastContext.jsx`
- `client/src/pages/Login.jsx`
- `client/src/pages/Register.jsx`
- `client/src/pages/Tasks.jsx`
- `client/src/styles/base.css`
- `client/src/styles/tokens.css`
- `client/src/components/common/AppShell.jsx`
- `client/src/components/common/Button.jsx`
- `client/src/components/common/ConfirmDialog.jsx`
- `client/src/components/common/Input.jsx`
- `client/src/components/common/ProtectedRoute.jsx`
- `client/src/components/common/Spinner.jsx`
- `client/src/components/tasks/TaskCard.jsx`

**Created this week**

- `client/package.json, index.html, vite.config.js, eslint.config.js` — Vite
- `client/src/main.jsx, App.jsx, App.css, index.css, assets/` — Vite
- `client/.env` — You copy .env.example
- `client/dist/` — npm run build

### Week 3 — Schedule, routines and day views

**Server**

- `server/src/controllers/routineController.js`
- `server/src/controllers/scheduleController.js`
- `server/src/models/RoutineInstance.js`
- `server/src/models/RoutineTemplate.js`
- `server/src/models/ScheduleTask.js`
- `server/src/routes/routineRoutes.js`
- `server/src/routes/scheduleRoutes.js`
- `server/src/services/routineService.js`
- `server/src/services/scheduleService.js`
- `server/src/utils/dates.js`
- `server/src/utils/status.js`
- `server/src/utils/time.js`

**Client**

- `client/src/api/routines.js`
- `client/src/api/schedules.js`
- `client/src/context/RoutineContext.jsx`
- `client/src/context/ScheduleContext.jsx`
- `client/src/context/ScheduleEditorContext.jsx`
- `client/src/hooks/useTodayItems.js`
- `client/src/pages/Dashboard.jsx`
- `client/src/pages/Routines.jsx`
- `client/src/pages/Today.jsx`
- `client/src/pages/Week.jsx`
- `client/src/utils/dates.js`
- `client/src/utils/dayItems.js`
- `client/src/components/common/AppShell.jsx`
- `client/src/components/schedule/ScheduleEditor.jsx`
- `client/src/components/tasks/TaskCard.jsx`

### Week 4 — Focus, analytics and reminders

**Server**

- `server/src/controllers/analyticsController.js`
- `server/src/controllers/authController.js`
- `server/src/models/FocusSession.js`
- `server/src/models/User.js`
- `server/src/routes/analyticsRoutes.js`
- `server/src/routes/authRoutes.js`
- `server/src/services/statsService.js`

**Client**

- `client/src/api/analytics.js`
- `client/src/context/FocusContext.jsx`
- `client/src/context/NotificationContext.jsx`
- `client/src/hooks/useFocusEngine.js`
- `client/src/hooks/useNotificationEngine.js`
- `client/src/pages/Analytics.jsx`
- `client/src/pages/FocusMetrics.jsx`
- `client/src/pages/Settings.jsx`
- `client/src/pages/Today.jsx`
- `client/src/utils/focusTimer.js`
- `client/src/utils/notificationRules.js`
- `client/src/utils/storage.js`
- `client/src/components/common/AppShell.jsx`
- `client/src/components/common/NotificationBell.jsx`
- `client/src/components/focus/FocusPanel.jsx`

**Created this week**

- `client/src/utils/notificationRules.test.js` — You

### Week 5 — Wallet, settings, security and tests

**Server**

- `server/tests/README.md`
- `server/package.json`
- `server/.env.example`
- `server/src/config/env.js`
- `server/src/controllers/analyticsController.js`
- `server/src/controllers/authController.js`
- `server/src/controllers/categoryController.js`
- `server/src/controllers/routineController.js`
- `server/src/controllers/walletController.js`
- `server/src/middleware/errorHandler.js`
- `server/src/middleware/rateLimit.js`
- `server/src/models/Budget.js`
- `server/src/models/Expense.js`
- `server/src/models/RoutineInstance.js`
- `server/src/models/ScheduleTask.js`
- `server/src/models/User.js`
- `server/src/routes/analyticsRoutes.js`
- `server/src/routes/authRoutes.js`
- `server/src/routes/scheduleRoutes.js`
- `server/src/routes/taskRoutes.js`
- `server/src/routes/walletRoutes.js`
- `server/src/services/routineService.js`
- `server/src/services/scheduleService.js`
- `server/src/services/walletService.js`
- `.gitignore`

**Client**

- `client/src/api/wallet.js`
- `client/src/context/WalletContext.jsx`
- `client/src/pages/Settings.jsx`
- `client/src/pages/Today.jsx`
- `client/src/pages/Wallet.jsx`
- `client/src/utils/money.js`
- `client/src/utils/dates.js`
- `client/src/App.jsx`, `client/src/App.css`
- `client/src/styles/base.css`
- `client/src/context/ToastContext.jsx`
- `client/src/components/common/AppShell.jsx`
- `client/src/components/common/ChartCard.jsx`
- `client/src/components/schedule/ScheduleEditor.jsx`
- `client/src/pages/Dashboard.jsx`
- `client/src/pages/Routines.jsx`
- `client/src/components/wallet/SpendingCalendar.jsx`

**Created this week**

- `client/src/utils/money.test.js` — You
- `client/src/utils/walletSummary.js`, `client/src/utils/walletSummary.test.js` — You
- `client/src/utils/dates.test.js` — You
- `client/src/utils/image.js`, `client/src/utils/image.test.js`, `server/src/utils/photo.js` — You
- `client/src/components/wallet/BudgetList.jsx`, `ExpenseForm.jsx`, `ExpenseList.jsx` — You
- `client/src/hooks/useCalendarKeys.js`, `client/src/components/common/RouteFocus.jsx` — You
- `server/tests/auth.test.js, ownership.test.js, schedule.test.js` — You
- `server/tests/helpers.js, security.test.js, limits.test.js, wallet.test.js, utils.test.js`, `server/vitest.config.mjs` — You

### Week 6 — Live for free

**Server**

- `server/.env.example`
- `server/package.json, server/package-lock.json` (engines, Step 6.1)
- `server/src/server.js`
- `server/src/config/env.js`
- `server/src/middleware/errorHandler.js`
- `server/tests/README.md, helpers.js` (where the test MongoDB is kept, Step 6.1)

**Client**

- `client/.env.example`
- `client/package.json, client/package-lock.json` (engines, Step 6.1)
- `client/src/api/client.js`
- `client/public/_headers`
- `client/public/_redirects`

**Project**

- `README.md`
- `.github/workflows/README.md`

**Created this week**

- `.github/workflows/ci.yml` — You
- `backup-YYYY-MM-DD/` — mongodump

## 5. Files that do not exist yet

These are made by a tool or by you during the build. Do not create them early.

| File | Made by | Step | What it is |
|---|---|---|---|
| `server/package.json, server/package-lock.json` | npm init and npm install | 1.1 | Lists the server packages and scripts |
| `server/node_modules/` | npm install | 1.1 | Installed packages. Never committed |
| `server/.env` | You copy .env.example | 1.1 | Real local settings. Never committed |
| `client/package.json, index.html, vite.config.js, eslint.config.js` | Vite | 2.1 | Client packages, the HTML page and the build settings |
| `client/src/main.jsx, App.jsx, App.css, index.css, assets/` | Vite | 2.1 | Start of the React app. You replace App.jsx with your routes in Step 2.5 |
| `client/.env` | You copy .env.example | 2.1 | Real local settings. Never committed |
| `client/dist/` | npm run build | 2.1 | The built website. Never committed |
| `client/src/utils/notificationRules.test.js` | You | 4.6 | Tests for the reminder rules |
| `client/src/api/slowServer.test.js` | You | UI-15 | Tests for the words of a long wait: after 5 seconds, and only as long as somebody waits |
| `client/src/utils/dayItems.test.js` | You | BUG-003, BUG-007, UI-07 | Tests for what is on a day and how it is counted, and for what the editor sends |
| `client/src/utils/money.test.js` | You | 5.1 | Tests for parseMoney and formatMoney |
| `client/src/utils/walletSummary.test.js` | You | 5.3 | Tests for the wallet totals and budget states |
| `client/src/utils/dates.test.js` | You | 5.4, 5.8 | Tests for the month grid, the arrow-key moves and the day names |
| `client/src/utils/focusTimer.test.js` | You | UI-11 | Tests for the timer rules: pause, sleep, finish, breaks, damaged saved data |
| `client/src/utils/insights.test.js` | You | UI-14 | Tests for the gaps in the line and the sentences over the charts |
| `client/src/utils/course.test.js` | You | UI-05 | Tests for the route, the punch patterns and the contour lines |
| `client/src/utils/planner.test.js`, `routines.test.js` | You | UI-10 | Tests for the day planner, and for how a routine is shown |
| `client/src/utils/recap.test.js` | You | UI-08 | Tests for the weekly recap: the week, the numbers, the best day, the words |
| `client/src/utils/streak.test.js` | You | UI-12 | Tests for the streak rules, the words and the stamps |
| `client/src/utils/image.test.js` | You | 5.5 | Tests for the photo size maths |
| `client/src/utils/taskGroups.test.js` | You | UI-09 | Tests for the tabs and groups of the Tasks page |
| `client/src/utils/taskLists.test.js` | You | BUG-008 | Tests for the two task lists: a load fills one, a change reaches both |
| `server/tests/auth.test.js, ownership.test.js, schedule.test.js` | You | 5.7 | API tests (the guide's four musts) |
| `server/tests/tasks.test.js` | You | UI-09 | Tests for the lists the Tasks page asks for |
| `server/tests/helpers.js, security.test.js, limits.test.js, wallet.test.js, utils.test.js`, `server/vitest.config.mjs` | You | 5.7 | The shared test helper, more tests, and the Vitest settings |
| `~/.cache/mongodb-binaries/` (outside the project) | mongodb-memory-server | 5.7, 6.1 | The MongoDB copy the tests download on their first run when no MongoDB is installed. npm install never downloads it |
| `.github/workflows/ci.yml` | You | 6.6 | Runs the tests on every push |
| `backup-YYYY-MM-DD/` | mongodump | 6.7 | Database backup. Keep it out of Git and off public sites |

## 6. Naming rules

| Kind of file | Rule | Example |
|---|---|---|
| Mongoose model | One per collection, singular, capital first letter | `models/Task.js` |
| Controller | Feature name + `Controller` | `controllers/taskController.js` |
| Route file | Feature name + `Routes` | `routes/taskRoutes.js` |
| Service | Feature name + `Service` | `services/scheduleService.js` |
| React component or page | Capital first letter, `.jsx` | `pages/Today.jsx`, `components/tasks/TaskCard.jsx` |
| Context | Name + `Context`, `.jsx` | `context/AuthContext.jsx` |
| Hook | Starts with `use` | `hooks/useTodayItems.js` |
| Test | Same name as the file it tests + `.test.js` | `utils/money.test.js` |
| Secrets | Only in `.env`, which Git ignores | `server/.env` |

**Keep the starter comment** at the top of each file. It tells future-you which step built the file.
