# MapMyDay Learning Areas

**What this is:** every topic you need to understand to build MapMyDay yourself, in the order you will meet it.

**How to use it:** `03-SIX-WEEK-PLAN.md` tells you which areas belong to each week. Read the area, do its exercises, then build the matching steps in `01-PROJECT-GUIDE.md`. Come back and answer "Check yourself" at the end of the week.

Each area has the same parts:

- **What it is** — in plain words.
- **In MapMyDay** — where the project uses it.
- **Likely seen in your course** — a guess. I do not know exactly what your IBM MERN course covered, so tick or cross these yourself.
- **New for you** — what this project adds on top.
- **Exercises** — small things to try before the real build. 15–30 minutes each.
- **Check yourself** — if you can answer these without looking, you know the area.
- **Read** — one free, official source.

**The test for every area:** can you explain it out loud to a friend, with no notes, in two minutes? If not, you have used it but not learned it yet.

---

## Overview

| # | Area | Week | Difficulty |
|---|---|---|---|
| 1 | HTTP and REST | 1 | Easy |
| 2 | Node.js and Express middleware | 1 | Easy |
| 3 | Environment variables and configuration | 1 | Easy |
| 4 | MongoDB and Mongoose basics | 1 | Medium |
| 5 | Passwords, JWT and authentication | 1 | Medium |
| 6 | Input validation | 1 | Easy |
| 7 | Error handling | 1 | Easy |
| 8 | Git and GitHub workflow | 1 | Easy |
| 9 | React components, state and effects | 2 | Medium |
| 10 | React Router | 2 | Easy |
| 11 | Context and state design | 2 | Medium |
| 12 | axios and interceptors | 2 | Easy |
| 13 | CSS variables, theme and layout | 2 | Easy |
| 14 | Authorization and ownership | 2 | Medium |
| 15 | Data modelling and indexes | 3 | Hard |
| 16 | Dates, times and timezones | 3 | Hard |
| 17 | Race conditions and safe writes | 3 | Hard |
| 18 | Pure functions and custom hooks | 3 | Medium |
| 19 | Timers and browser storage | 4 | Medium |
| 20 | Aggregation pipeline | 4 | Hard |
| 21 | Charts with Chart.js | 4 | Easy |
| 22 | Browser Notification API | 4 | Medium |
| 23 | Unit testing with Vitest | 4 | Medium |
| 24 | Money as whole numbers | 5 | Medium |
| 25 | Web security basics | 5 | Hard |
| 26 | API testing with supertest | 5 | Medium |
| 27 | Accessibility and responsive layout | 5 | Easy |
| 28 | Deployment, DNS and HTTPS | 6 | Medium |
| 29 | CI with GitHub Actions | 6 | Easy |

---

## Week 1 areas

### 1. HTTP and REST

**What it is.** HTTP is how a browser and a server talk: a request (method, address, headers, body) and a response (status code, headers, body). REST is a habit for naming addresses: nouns for things, methods for actions.

**In MapMyDay.** `GET /api/tasks` lists tasks, `POST /api/tasks` creates one, `PUT /api/tasks/:id` changes one, `DELETE /api/tasks/:id` removes one.

**Likely seen in your course.** GET and POST, JSON, status 200 and 404.

**New for you.** Choosing the right status code (`400` against `401` against `404`), `PATCH` for a small change, one response shape for the whole API.

**Exercises**

1. Open any website with DevTools → Network. Click one request. Find the method, status, request headers and response body.
2. For each sentence, write the method and path: "show one routine", "switch a routine off", "delete all slots on 26 October".

**Check yourself**

- What is the difference between `401` and `404`?
- Why should a `GET` request never change data?
- What is a header? Name two.

**Read:** MDN, "An overview of HTTP" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview

### 2. Node.js and Express middleware

**What it is.** Node runs JavaScript outside the browser. Express is a small library for building a web server. An Express app is a chain of functions called middleware; each one receives `(req, res, next)`.

**In MapMyDay.** `helmet`, `cors`, the JSON reader, the rate limiter, the auth check and the validators are all middleware.

**Likely seen in your course.** `app.get`, `app.listen`, `express.json()`, routers.

**New for you.** Why order matters, writing your own middleware, splitting `app.js` from `server.js`, Express 5 handling `async` errors.

**Exercises**

1. Write a middleware that logs the method, path and how many milliseconds the request took.
2. Put a middleware after your routes and one before. Which one runs for `GET /health`? Why?

**Check yourself**

- What happens if a middleware forgets to call `next()`?
- How does Express know a function is an error handler?
- Why keep `app.listen` out of `app.js`?

**Read:** Express, "Using middleware" — https://expressjs.com/en/guide/using-middleware.html

### 3. Environment variables and configuration

**What it is.** Settings that live outside the code, so the same code can run on your PC and on the live server with different values.

**In MapMyDay.** `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `PORT` on the server. `VITE_API_URL` on the client.

**Likely seen in your course.** `dotenv` and a `.env` file.

**New for you.** Stopping the server when a required value is missing; `.env.example`; why client variables are public.

**Exercises**

1. Write `config/env.js` that throws a clear error when `JWT_SECRET` is missing.
2. Build the client, then search the `dist/` folder for your API address. What does that tell you about secrets in the client?

**Check yourself**

- Why must `.env` never be committed?
- Why is a missing secret better as a crash at start than a default value?

**Read:** Vite, "Env Variables and Modes" — https://vite.dev/guide/env-and-mode

### 4. MongoDB and Mongoose basics

**What it is.** MongoDB stores JSON-like documents in collections. Mongoose adds a schema: the fields, their types and their limits.

**In MapMyDay.** Every model in `server/src/models/`.

**Likely seen in your course.** `find`, `findById`, `create`, a simple schema.

**New for you.** `select: false`, `timestamps`, `toJSON` transforms, `runValidators` on updates, `lean()`, unique indexes.

**Exercises**

1. Make a `Note` model with a required title of at most 50 characters. Try to save a title of 60 characters with `create`, then with `updateOne`. What is different?
2. Add a unique index on `title`. Insert the same title twice and read the error object. What is `error.code`?

**Check yourself**

- What is the difference between a schema and a model?
- When do schema validators run, and when do they not?
- What does a unique index protect you from that an `if` in your code cannot?

**Read:** Mongoose, "Schemas" — https://mongoosejs.com/docs/guide.html

### 5. Passwords, JWT and authentication

**What it is.** Authentication answers "who are you?". The server stores a one-way hash of the password. After login it gives the client a signed token; the client sends it with every request.

**In MapMyDay.** Register, login, the auth middleware, password change.

**Likely seen in your course.** bcrypt and `jsonwebtoken` in a simple login.

**New for you.** What is inside a token (`sub`, `exp`, your own `type`), cancelling tokens with a version number, why the token must not hold secrets, where the client keeps it and the risk of that choice.

**Exercises**

1. Sign a token, paste it into jwt.io, and read the payload. Change one letter and verify it in Node. What happens?
2. Hash the same password twice with bcrypt. Are the two hashes equal? Why does `compare` still work?

**Check yourself**

- Why can the server trust a token without looking in a database?
- A user changes their password. How do old tokens stop working in MapMyDay?
- What is the difference between hashing and encrypting?

**Read:** jwt.io, "Introduction to JSON Web Tokens" — https://jwt.io/introduction

### 6. Input validation

**What it is.** Checking that what the client sent has the right type, size and format before using it.

**In MapMyDay.** `express-validator` rules in front of every route that receives data.

**Likely seen in your course.** Maybe simple `if (!email)` checks.

**New for you.** Rule chains, a shared `validate` function, cleaning values (`trim`, `normalizeEmail`), allow-lists for updates.

**Exercises**

1. Write rules for a slot: `title` 1–255 characters, `start_time` and `end_time` in `HH:MM` form.
2. Send `{"email": {"$gt": ""}}` to a login route that has no validation and uses `User.findOne({ email })`. What does the query become? Then add `isEmail()` and try again.

**Check yourself**

- The form already checks the input. Why check again on the server?
- What is an allow-list, and what goes wrong without one?

**Read:** express-validator, "Getting Started" — https://express-validator.github.io/docs/guides/getting-started

### 7. Error handling

**What it is.** One planned path for everything that goes wrong.

**In MapMyDay.** `AppError`, the `notFound` handler and the final `errorHandler`.

**Likely seen in your course.** `try/catch` in each route.

**New for you.** Throwing instead of repeating `res.status(...)`, turning database errors into friendly messages, never showing internals to the user.

**Exercises**

1. Throw a plain `Error` in a route. What does the client see? What does the server log show?
2. Make the handler answer a duplicate-key error with "Already exists".

**Check yourself**

- Why should a `500` response not include `err.message`?
- Where must the error handler be placed in `app.js`, and why?

**Read:** Express, "Error Handling" — https://expressjs.com/en/guide/error-handling.html

### 8. Git and GitHub workflow

**What it is.** Git saves the history of your code. A branch is a separate line of work. A pull request asks to merge a branch.

**In MapMyDay.** One branch per feature, small commits, a pull request to merge.

**Likely seen in your course.** `add`, `commit`, `push`.

**New for you.** Feature branches, reading a diff before committing, writing a message that says why, `.gitignore`, undoing a mistake.

**Exercises**

1. Make a branch, change a file, run `git diff`, commit, open a pull request, merge it, delete the branch.
2. Commit a file by mistake, then remove it from the last commit without losing the file.

**Check yourself**

- What is the difference between `git add` and `git commit`?
- You committed a secret and pushed it. Is deleting the file in the next commit enough? Why not?

**Read:** GitHub, "GitHub flow" — https://docs.github.com/en/get-started/using-github/github-flow

---

## Week 2 areas

### 9. React components, state and effects

**What it is.** A component is a function that returns what to show. State is data that, when changed, makes React draw again. An effect runs code after drawing (fetching, timers).

**In MapMyDay.** Every page and component.

**Likely seen in your course.** `useState`, `useEffect`, props, lists with `key`, forms.

**New for you.** `useMemo` for calculated values, `useCallback`, `useRef`, effect cleanup, and the rule "do not store what you can calculate".

**Exercises**

1. Build a list with a search box. Store only the full list and the search text in state. Calculate the filtered list.
2. Start a `setInterval` in an effect without cleanup. Leave the page and come back three times. Watch the console. Then add the cleanup.

**Check yourself**

- What makes a component draw again?
- What is the dependency array of `useEffect` for?
- When is `useMemo` worth using?

**Read:** React, "You Might Not Need an Effect" — https://react.dev/learn/you-might-not-need-an-effect

### 10. React Router

**What it is.** Shows a different page for each address without loading a new HTML file.

**In MapMyDay.** `/login`, `/today`, `/wallet` and the rest; the protected-route wrapper.

**Likely seen in your course.** `Routes`, `Route`, `Link`.

**New for you.** `Navigate` for redirects, `useNavigate`, `useLocation`, `useSearchParams` (the old project opens the editor from `?edit=2026-10-26`), and why the host needs a fallback to `index.html`.

**Exercises**

1. Make `/secret` redirect to `/login` unless a `loggedIn` value is true.
2. Read `?date=` from the address and show it on the page.

**Check yourself**

- Why does refreshing `/today` give a 404 on a plain static host?
- What is the difference between `<Link>` and `<a>`?

**Read:** React Router documentation — https://reactrouter.com

### 11. Context and state design

**What it is.** Context lets many components read the same data without passing props through every level.

**In MapMyDay.** Auth, theme, tasks, schedule, routines, wallet, focus, toasts and notifications each have a context.

**Likely seen in your course.** Maybe one simple context, or Redux.

**New for you.** Deciding what belongs in a context (shared, long-lived) and what stays in a page (form text). Caching by key (`scheduleByDate[date]`). Provider order, because one context may need another.

**Exercises**

1. Move a `theme` value from props into a context. Count how many components you no longer have to touch.
2. Draw the provider tree for MapMyDay on paper. Which providers must be inside the router, and why?

**Check yourself**

- What happens to every component that reads a context when its value changes?
- Why does the toast provider sit inside the router while the wallet provider sits outside?

**Read:** React, "Passing Data Deeply with Context" — https://react.dev/learn/passing-data-deeply-with-context

### 12. axios and interceptors

**What it is.** axios sends HTTP requests. An interceptor is a function that runs on every request or every response.

**In MapMyDay.** One file adds the token to each request and handles `401`.

**Likely seen in your course.** `axios.get` or `fetch`.

**New for you.** One shared instance, `baseURL`, `timeout`, interceptors, a single error shape for the whole client.

**Exercises**

1. Make an instance with a 1-second timeout and call a slow address. What error do you get?
2. Write a response interceptor that logs every status code.

**Check yourself**

- Why handle `401` in one place and not in every page?
- Why must other error codes not log the user out?

**Read:** axios, "Interceptors" — https://axios-http.com/docs/interceptors

### 13. CSS variables, theme and layout

**What it is.** CSS variables hold a value once and reuse it. Flexbox and grid arrange boxes.

**In MapMyDay.** Colours, spacing and font sizes are variables; dark mode swaps them.

**Likely seen in your course.** Basic CSS, maybe flexbox.

**New for you.** A small design system (tokens), `data-theme`, grid for the calendar, media queries for phones.

**Exercises**

1. Build a 7-column calendar grid with CSS grid.
2. Add a dark theme to a page by changing only variables.

**Check yourself**

- Why is `var(--primary)` better than writing `#3b82f6` in 40 places?
- When do you choose grid over flexbox?

**Read:** MDN, "Using CSS custom properties" — https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties

### 14. Authorization and ownership

**What it is.** Authentication is "who are you". Authorization is "are you allowed to touch this record".

**In MapMyDay.** Every task, slot, routine and expense belongs to one user.

**Likely seen in your course.** Probably a login check only.

**New for you.** Putting the owner in every query; answering `404` for other people's records; testing with two users.

**Exercises**

1. Write a route that loads a note by id only. With two users, read user B's note as user A. Then fix it.
2. List every place in the schedule and routine services where an id comes from the client. Is the owner in each query?

**Check yourself**

- A user is logged in. Why is that not enough to let them read `/api/tasks/123`?
- Why answer `404` instead of `403`?

**Read:** OWASP, "Authorization Cheat Sheet" — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html

---

## Week 3 areas

### 15. Data modelling and indexes

**What it is.** Deciding which collections exist, what is stored inside a document and what is linked by id, and which indexes make queries fast and keep data unique.

**In MapMyDay.** Routine items are embedded in the template. Slots are their own collection. One instance per routine per day is guaranteed by a unique index.

**Likely seen in your course.** One or two simple models.

**New for you.** Embed or reference; compound indexes; index order; copying data on purpose (an instance copies the template's items so later edits do not change past days).

**Exercises**

1. A routine has items. Write two designs: items embedded, items in their own collection. List one good and one bad point for each.
2. Add the index `{ user: 1, scheduled_date: 1 }` and run a query with `.explain('executionStats')` before and after. Compare `totalDocsExamined`.

**Check yourself**

- When is embedding the right choice?
- Why does the instance copy the items instead of pointing to the template?
- What does the index `{ user, template, date }` with `unique: true` guarantee?

**Read:** MongoDB, "Data Modeling" — https://www.mongodb.com/docs/manual/data-modeling/

### 16. Dates, times and timezones

**What it is.** A moment in time is the same everywhere, but the calendar date depends on the place.

**In MapMyDay.** Each user has a timezone. The server calculates "today" for that user. Dates are stored as `YYYY-MM-DD` text and times as `HH:MM` text.

**Likely seen in your course.** `new Date()`.

**New for you.** UTC against local time, `Intl.DateTimeFormat` with `timeZone`, why `toISOString()` gives the wrong day, date maths in UTC, why text dates sort correctly.

**Exercises**

1. At any time, print `new Date().toISOString().slice(0, 10)` and the same moment formatted for `Asia/Colombo` and `America/Los_Angeles`. When do they differ?
2. Write `addDays('2026-10-31', 1)` and `monthRange('2028-02')` and test them.

**Check yourself**

- A user in Colombo opens the app at 02:00. What date does a server in the USA think it is? How does MapMyDay get the right answer?
- Why are `'09:05'` and `'9:05'` a problem when sorting text?

**Read:** MDN, "Intl.DateTimeFormat" — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat

### 17. Race conditions and safe writes

**What it is.** Two requests arrive almost together. Both read "nothing exists", both create. Now there are two, or one crashes.

**In MapMyDay.** The Today page asks for the schedule and the routines at once; both try to create today's routine copies.

**Likely seen in your course.** Probably not.

**New for you.** Upsert, unique indexes as the real guard, "check first, change after", ignoring a duplicate-key error on purpose.

**Exercises**

1. Write "find, and if missing, create" for a counter document. Call it 20 times at once with `Promise.all`. How many documents exist? Fix it with an upsert and a unique index.
2. Find the "delete then validate" bug in the old `scheduleService.js` and explain it in your own words.

**Check yourself**

- Why is an `if (!exists) create()` not safe?
- What is an upsert?
- In a save with several steps, what should happen before the first write?

**Read:** MongoDB, "Upsert" in `db.collection.updateOne()` — https://www.mongodb.com/docs/manual/reference/method/db.collection.updateOne/

### 18. Pure functions and custom hooks

**What it is.** A pure function gives the same output for the same input and changes nothing outside itself. A custom hook is your own function, named `useSomething`, that uses React hooks.

**In MapMyDay.** `bucketDayItems`, `summarizeDay`, `collectDueTriggers`, `parseMoney` are pure. `useTodayItems`, `useFocusEngine`, `useNotificationEngine` are custom hooks.

**Likely seen in your course.** Built-in hooks only.

**New for you.** Moving logic out of components; passing `now` in as an argument so a function can be tested; one hook used by two pages so they never disagree.

**Exercises**

1. Take a component that sorts and groups inside its body. Move that logic to a pure function in `utils/` and call it.
2. Write `useClock(intervalMs)` that returns the current time and cleans up its interval.

**Check yourself**

- Why is a function that calls `new Date()` inside hard to test?
- What are the two rules of hooks?

**Read:** React, "Reusing Logic with Custom Hooks" — https://react.dev/learn/reusing-logic-with-custom-hooks

---

## Week 4 areas

### 19. Timers and browser storage

**What it is.** `setInterval` runs code again and again. `localStorage` keeps small text values in the browser, even after closing it.

**In MapMyDay.** The focus timer, the reminder engine, the saved theme and token.

**Likely seen in your course.** `setTimeout`, maybe `localStorage`.

**New for you.** Timers are not exact and stop in background tabs; calculate from timestamps; `try/catch` around storage; keys per user; the `storage` event between tabs.

**Exercises**

1. Build a countdown that counts ticks. Switch tabs for two minutes. Is it right? Rebuild it using `Date.now()`.
2. Save an object in `localStorage` and read it back safely when the stored text is broken.

**Check yourself**

- Why does counting ticks give the wrong time?
- What can make `localStorage.setItem` throw?

**Read:** MDN, "Window: localStorage" — https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

### 20. Aggregation pipeline

**What it is.** A way to ask MongoDB for calculated results: filter, group, count, sum, sort — in stages.

**In MapMyDay.** Tasks done per day, focus minutes per week, spending per category.

**Likely seen in your course.** Probably only `find`.

**New for you.** `$match`, `$group`, `$sum`, `$cond`, `$sort`, `$project`; converting ids to `ObjectId` yourself; filling empty days in JavaScript.

**Exercises**

1. Insert 10 tasks over 3 days. Write a pipeline that returns total and completed per day.
2. Remove the `$match` on the user and look at the result. Why is that dangerous?

**Check yourself**

- What does `$group` need as its `_id`?
- Why must `$match` come first?
- Your pipeline returns an empty list and no error. What do you check first?

**Read:** MongoDB, "Aggregation Pipeline" — https://www.mongodb.com/docs/manual/core/aggregation-pipeline/

### 21. Charts with Chart.js

**What it is.** A library that draws line, bar and pie charts on a canvas.

**In MapMyDay.** Analytics, Focus Metrics, and the wallet doughnut.

**Likely seen in your course.** Probably not.

**New for you.** Registering chart parts, the `data` and `options` objects, memoizing them, theme colours, an empty state, a text version for screen readers.

**Exercises**

1. Draw a bar chart of 7 numbers with `react-chartjs-2`.
2. Make its colours change when you switch theme.

**Check yourself**

- Why wrap `data` in `useMemo`?
- Why does a chart need a text version next to it?

**Read:** Chart.js, "Getting Started" — https://www.chartjs.org/docs/latest/getting-started/

### 22. Browser Notification API

**What it is.** Lets a website show a system notification after the user allows it.

**In MapMyDay.** Reminders before, at and after a slot.

**Likely seen in your course.** No.

**New for you.** Permission states (`default`, `granted`, `denied`), asking only after a click, a fallback inside the app, stopping repeats, one sender among several tabs.

**Exercises**

1. A button that asks for permission and then shows one notification.
2. Open the page in two tabs and make only one of them log "I am the leader".

**Check yourself**

- Why can you not ask for permission when the page loads?
- How does MapMyDay avoid sending the same reminder twice?

**Read:** MDN, "Using the Notifications API" — https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API

### 23. Unit testing with Vitest

**What it is.** Small programs that call your function and check the answer, so a later change cannot break it silently.

**In MapMyDay.** Tests for money, day buckets and reminder rules.

**Likely seen in your course.** Maybe a little Jest.

**New for you.** `describe`, `it`, `expect`; testing edges (zero, empty, midnight); writing the test before fixing a bug.

**Exercises**

1. Write 5 tests for `bucketDayItems`, including a slot that ends exactly now.
2. Break the function on purpose. Does a test fail? If not, the tests are too weak.

**Check yourself**

- What makes a function easy to test?
- What is an edge case? Name three for a time slot.

**Read:** Vitest, "Getting Started" — https://vitest.dev/guide/

---

## Week 5 areas

### 24. Money as whole numbers

**What it is.** Decimal numbers in JavaScript are not exact. Money must be stored as whole cents.

**In MapMyDay.** `amount_cents` everywhere; `parseMoney` and `formatMoney` in the client.

**Likely seen in your course.** No.

**New for you.** Reading money from text without multiplying, `Intl.NumberFormat`, currencies with no decimals (yen).

**Exercises**

1. In the console, run `0.1 + 0.2` and `19.99 * 100`.
2. Write `parseMoney` so that `'19.99'`, `'1,234.5'` and `'7'` all give the right cents.

**Check yourself**

- Why is `Math.round(amount * 100)` not a safe plan?
- 1234 minor units of yen is how many yen?

**Read:** MDN, "Intl.NumberFormat" — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat

### 25. Web security basics

**What it is.** Knowing the common ways a web app is attacked and the habit that stops each one.

**In MapMyDay.** The whole checklist in Part 7 of the guide.

**Likely seen in your course.** Hashing passwords, maybe CORS.

**New for you.** Injection, broken access control, cross-site scripting (XSS), rate limiting behind a proxy, limits on size, security headers and Content-Security-Policy, dependency updates.

**Exercises**

1. For each line in the Part 7 checklist, write one sentence: "Without this, an attacker could …".
2. Run `npm audit` and read one advisory fully. Is the vulnerable code used when your app runs, or only when it is built?

**Check yourself**

- What does CORS protect, and what does it not protect?
- Why does a free database need request size limits?
- What can a stolen token do, and for how long?

**Read:** OWASP Top Ten — https://owasp.org/www-project-top-ten/

### 26. API testing with supertest

**What it is.** Tests that send real HTTP requests to your Express app inside the test, with a temporary database.

**In MapMyDay.** Tests for login, ownership and the schedule save.

**Likely seen in your course.** Probably manual tests with Postman.

**New for you.** Importing `app` without starting a port, a database in memory, creating two users in a test, testing the failure paths.

**Exercises**

1. Test that `GET /api/auth/me` without a token answers `401`.
2. Test that user A gets `404` for user B's task.

**Check yourself**

- Why test the "wrong user" case and not only the happy case?
- Why use a temporary database in tests?

**Read:** supertest on npm — https://www.npmjs.com/package/supertest

### 27. Accessibility and responsive layout

**What it is.** Making the app usable with a keyboard, a screen reader and a small screen.

**In MapMyDay.** Labels, focus outlines, dialogs that close on Escape, text beside every colour signal.

**Likely seen in your course.** Maybe media queries.

**New for you.** Semantic HTML (`button`, `label`, `nav`, `main`), `aria-label`, `aria-live` for messages, focus control in dialogs.

**Exercises**

1. Use your Tasks page with the keyboard only. Write down every place you get stuck.
2. Open the app at 360 px wide in DevTools and fix what overflows.

**Check yourself**

- Why is a `<div onClick>` worse than a `<button>`?
- Why is red alone not enough to say "over budget"?

**Read:** MDN, "Accessibility" — https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility

---

## Week 6 areas

### 28. Deployment, DNS and HTTPS

**What it is.** Putting your code on computers that are always online, giving them an address, and using an encrypted connection.

**In MapMyDay.** Database on Atlas, server on Render, client on Cloudflare Pages.

**Likely seen in your course.** Maybe one simple deploy.

**New for you.** Three services that must know each other's addresses; build-time against run-time variables; a proxy in front of the server; a server that sleeps; logs on the host; a custom domain and DNS records.

**Exercises**

1. Draw the live system: which service calls which, and which environment variable holds each address.
2. Break one variable on purpose (wrong `CORS_ORIGIN`), read the error in the browser console, and fix it.

**Check yourself**

- Why does the client need a rebuild when `VITE_API_URL` changes, but the server only needs a restart for `CORS_ORIGIN`?
- What is a CNAME record?
- Where do you look first when the live site shows an error?

**Read:** Render, "Deploy a Node Express App" — https://render.com/docs/deploy-node-express-app

### 29. CI with GitHub Actions

**What it is.** A robot that runs your tests and build on every push.

**In MapMyDay.** One workflow file.

**Likely seen in your course.** Probably not.

**New for you.** The workflow file, jobs and steps, reading a failed run, secrets (and why none are needed for these tests).

**Exercises**

1. Add the workflow from Step 6.6 and push.
2. Break a test, push, and read the failed log. Fix it.

**Check yourself**

- What starts a workflow?
- Why is CI useful even when you work alone?

**Read:** GitHub, "Quickstart for GitHub Actions" — https://docs.github.com/en/actions/writing-workflows/quickstart

---

## How to study so it stays

1. **Type every line yourself.** No copy and paste, even from this guide.
2. **Predict, then run.** Before you press Enter, say what you expect. A surprise is where the learning is.
3. **Break it on purpose.** Remove the owner from a query, delete a cleanup function, send bad input. See what happens.
4. **Use AI as a teacher, not a writer.** Good: "Explain why this query returns nothing." Bad: "Write the schedule service."
5. **Keep a learning log.** One file, three lines a day: what I built, what confused me, what I now understand.
6. **Explain it on Sunday.** Record yourself explaining the week's work for five minutes. Where you stop is what to read again.
