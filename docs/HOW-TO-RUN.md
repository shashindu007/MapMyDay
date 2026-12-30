# How to run MapMyDay on localhost

MapMyDay has **two programs** that run at the same time, and both need **MongoDB** (the database):

| Program | Folder | Address |
|---|---|---|
| **Server** (API) | `server/` | http://localhost:3010 |
| **Client** (website) | `client/` | http://localhost:5173 |

Open the terminal in VS Code with **Ctrl + backtick** (the key above Tab). You need **two terminals**: click the **+** button in the terminal panel to open the second one.

> **What works today (Step 6.1):** register and log in, then use Today, Calendar, Week, Tasks, Routines, Wallet, Insights (with the tabs Plans and Focus) and Settings. Today has the focus timer and today's spending. Reminders show as toasts, in the bell and (if you allow it) as browser notifications. Every line of the security checklist (guide Part 7) is checked. The whole app works with the keyboard only and at 360 px wide. The code is ready to host: `client/public/_headers` holds the Content-Security-Policy and `_redirects` makes every address load the app (see "Check that it is ready to host" below). It is not online yet: that is Steps 6.2–6.4.
> **Not built yet:** snooze for reminders (Week 6).
> **Tests:** `npm test` works in both `server` and `client` (see "Other useful commands").

---

## Run it (every time)

### Step 1. Check that MongoDB is running
```
netstat -ano | findstr 27017
```
- A line with `LISTENING` means MongoDB is running.
- Nothing printed means it is stopped. Press `Win + R`, type `services.msc`, find **MongoDB Server**, right-click it and choose **Start**.

### Step 2. (Optional) Get the latest code
```
cd C:\Users\shashindu\Shashindu_projects\MapMyDay
git checkout main
git pull
```
If the output says `package.json` changed, run `npm install` inside `server` and inside `client`.

### Step 3. Start the server (Terminal 1)
```
cd C:\Users\shashindu\Shashindu_projects\MapMyDay\server
npm run dev
```
Wait until you see:
```
Connected to MongoDB
API on port 3010 (development), accepting requests from http://localhost:5173
```
The end of the line lists the websites that may call the API (`CORS_ORIGIN`).
Leave this terminal open. The server restarts by itself when you save a file.

### Step 4. Start the website (Terminal 2)
```
cd C:\Users\shashindu\Shashindu_projects\MapMyDay\client
npm run dev
```
Wait until you see:
```
➜  Local:   http://localhost:5173/
```
Leave this terminal open too. The website updates by itself when you save a file.

### Step 5. Open it in the browser
- **Website:** http://localhost:5173. You see the **Login** page. The first time, click **Create one** (under the form). **Show** in the password box lets you read what you type. Registering logs you in and opens **Today**.
- **Server check:** http://localhost:3010/health. You see `{"ok":true}`. A line like `GET /health 200 4ms` also appears in Terminal 1.

### Step 6. Stop everything
Click each terminal and press **Ctrl + C**.

---

## A quick tour (to check that everything works)

| Page | Try this |
|---|---|
| **Tasks** | Add a task for next week and one without a day: both are in **To do**. Press the circle to complete one, then Undo. Delete one (it asks first). |
| **Plan day** (button on every page) | Plan a time slot for today, for example 14:00–15:00. Try an overlapping slot: it is refused. |
| **Routines** | Make a routine with two steps. Its card shows them, and it appears on Today. If you change it later, today keeps its old steps. |
| **Today** | Your day is a route on a map. Slots move from later to **Now** to **Did you finish this?** by themselves. Press **Complete**: the checkpoint and your card are punched, and **Undo** is offered. Press **Focus on this** to start the timer on the whole screen. **Escape** leaves that screen and the timer goes on; its badge shows on every page and opens the screen again. At the end you can take a 5-minute break. "Spent today" shows what you spent today. |
| **Calendar** | A month with dots: more dots mean a fuller day, and a green mark means everything was done. Choose a day to see its plan. |
| **Week** | At the top, where your time went: last week until Tuesday, then this week. Below it, seven days on one route. Press a day to see its plan. Your streak and your stamps are at the end. |
| **Insights** | Two tabs, **Plans** and **Focus**, each with its own address (`/analytics`, `/focus-metrics`). Every chart has a table. A free day is a gap in the line, and today joins the line when all of it is done. A new account shows empty states until you finish some tasks and focus sessions. With enough data, the titles say the result, such as "You finish most between 09:00 and 11:00". |
| **Wallet** | Add a spending category (under Budgets), then an expense such as `1,250.50`: amount, category, **Add** (the day and a note are behind "More"). The sentence at the top, the budgets and the bars under "Where it went" change at once. Set a budget with "Set budget"; it says "Near the limit" from 80% and "Over by …" when over. **Delete** an expense, then press **Undo** in the message. Use ‹ and › to change the month. In the **spending calendar**, choose a day: the bars, budgets and list show only that day (open F12 → Network: no request is sent). Choose it again for the whole month. |
| **Settings** | Four parts, each with its own address and its own Save. **Profile**: name, email, bio, phone, location, a photo (any size: it is made 256 px on your device first), and a switch that hides the streak and the stamps. **Region**: your device's timezone is offered; the currency can only change while the Wallet is empty. **Reminders**: how early to remind you, quiet hours, the morning summary, browser notifications. **Password**: other devices are logged out after a change. Type something in Profile and open Region: a line says "Not saved yet: Profile." |
| **Server off** (stop Terminal 1) | Open any page or refresh it: the title and the menu stay, and a card says what could not be loaded, with **Try again**. Start the server and press it: the page comes back. |
| **Bell** | Reminders sent today, and the ones coming up. |
| **Keyboard only** (put the mouse away) | Press **Tab**: the first stop is "Skip to main content"; **Enter** jumps past the links. Tab and **Shift + Tab** reach every button, link and box, each with a magenta outline. In a calendar (Calendar, Wallet), Tab stops once and the **arrow keys** move between days (**Home** and **End**: first and last day). **Enter** or **Space** presses a button or ticks a box. **Escape** closes the editors, the dialogs and every menu, and the focus goes back to the button that opened it. After a page change the focus is on the page's heading, and the browser tab says the page's name. |
| **Phone** (F12 → the phone icon → 360 px wide) | Nothing is cut off or needs sideways scrolling. The bar at the bottom holds Today, Calendar, Plan day, Tasks and **More**; Escape closes the More menu. |

Tip: a reminder comes 10 minutes before a slot starts (you can change this), when it starts, and when it ends. Open two tabs: the reminder still arrives only once.

---

## Try the server on its own (optional)

You can call the API without the website, with **Thunder Client** (a VS Code extension) or Postman. Terminal 1 must be running.

**Register**
- `POST http://localhost:3010/api/auth/register`
- Body (JSON): `{ "name": "Shashindu", "email": "me@test.com", "password": "my-password-1" }`
- Expected: status **201**, with `user` and `token`.

**Log in**
- `POST http://localhost:3010/api/auth/login`
- Body (JSON): `{ "email": "me@test.com", "password": "my-password-1" }`
- Expected: status **200**, with a `token`. Copy it.

**Any other route**
- Add the header `Authorization: Bearer <paste your token here>`.

Tip: paste a token into https://jwt.io to read what is inside it.

### All routes that work today
Every route except `/health`, register and login **needs login** (the `Authorization` header). Each user only ever sees their own data.

| Area | Routes |
|---|---|
| Health | `GET /health` |
| Account `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `PUT /update-profile` (also notification settings and currency), `PUT /change-password`, `POST /logout`, `GET /profile-photo`, `PUT /profile-photo` (a JPEG or PNG data URL under 200 KB; the only route that may send up to 300 KB), `DELETE /profile-photo` |
| Categories `/api/categories` | `GET /` (`?kind=task` or `?kind=spend`), `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id` (refused with 409 while a spend category has expenses) |
| Tasks `/api/tasks` | `GET /` (filters, pages of 100), `GET /today`, `GET /week`, `GET /upcoming`, `POST /`, `POST /bulk-delete`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/status`, `PATCH /:id/complete` |
| Schedule `/api/schedules` | `GET /today`, `GET /tomorrow`, `GET /range`, `GET /:date`, `PUT /:date` (replace a whole day), `DELETE /:date`, `POST /`, `PATCH /tasks/:id`, `PATCH /tasks/:id/status`, `DELETE /tasks/:id` |
| Routines `/api/routines` | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id/activate`, `DELETE /:id`, `GET /daily/:date` (makes the day's copies), `PATCH /instances/:id/items/:itemId`, `PATCH /instances/:id/items/:itemId/complete` |
| Analytics `/api/analytics` | `POST /focus-session`, `GET /focus-sessions`, `GET /summary`, `GET /daily/:date`, `GET /weekly`, `GET /monthly`, `GET /trends`, `GET /time-management`, `GET /focus-insights` |
| Wallet `/api/wallet` | `GET /summary`, `GET /today`, `GET /expenses`, `POST /expenses`, `PUT /expenses/:id`, `DELETE /expenses/:id`, `GET /budgets`, `POST /budgets`, `PUT /budgets/:id`, `DELETE /budgets/:id`. The lists and the summary take `?period=2026-11` (no period means this month) |

Dates look like `2026-11-25` and times like `09:30`, always in **your** timezone (set when you register).

Lists have limits, so no answer can grow without end: tasks come in pages of 100; a day holds at most 50 slots; you can have at most 100 categories of each kind and 50 routines; a month holds at most 1,000 expenses; `GET /api/analytics/focus-sessions` sends at most 1,000 sessions (with `truncated: true` when there were more). Ranges: 31 days for schedules, 365 for analytics.

Money is always a **whole number of cents** in `amount_cents`: LKR 19.99 is `1999`. `19.99` and the text `"1999"` are refused. Your currency is one of LKR, USD, EUR, GBP, INR, JPY, AUD, CAD, SGD, AED (LKR if you choose none), and it cannot change once you have expenses or budgets.

**Try the wallet** (with your token): create a spend category with `POST /api/categories` and `{ "name": "Food", "kind": "spend" }`. Add an expense with `POST /api/wallet/expenses` and `{ "amount_cents": 1999, "category": "<the category id>" }`. Then open `GET /api/wallet/summary`.

---

## If something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| `Could not connect to MongoDB` | MongoDB is not running | Do Step 1 again |
| `Missing required setting(s) in server/.env` | A line is missing in `.env` | Compare `server/.env` with `server/.env.example` |
| `JWT_SECRET in server/.env must be a random text of at least 32 characters` | The secret is short, or still the example text | Make a new one with the command in `.env.example` and put it in `server/.env`. Everyone has to log in again after it changes |
| `CORS_ORIGIN cannot be *` | `*` would let every website call your API | Write the website address instead, like `http://localhost:5173` |
| `Could not start the API on port 3010: it is already in use` (or Vite says port `5173` is in use) | An old server is still running | Find it with `netstat -ano \| findstr 3010`, then stop it with `taskkill /F /PID <the last number>`. `taskkill /F /IM node.exe` also works, but stops **every** Node program on your PC |
| `Cannot find module ...` | Packages are not installed | Run `npm install` in that folder |
| `'npm' is not recognized` | Node.js is not installed | Install Node.js, then reopen the terminal |
| The website is blank | A JavaScript error | Press `F12` in the browser, open **Console**, and read the red text |
| `Too many requests` (429) | The rate limit blocked you | The API allows 300 requests per 15 minutes; register allows 10 per hour; login allows 10 failed tries per 15 minutes. Wait, or restart the server to reset the counts |
| You are sent back to the Login page | The token is old, changed or cancelled (401) | Log in again |
| A browser error mentioning **CORS** | The website address is not allowed | Open the site at `http://localhost:5173`, and check `CORS_ORIGIN` in `server/.env` |
| No reminders arrive | Notifications are off, it is quiet time, or the reminder is more than 5 minutes late | Check **Settings → Notifications**. A reminder that was due while the laptop was closed for longer than 5 minutes is skipped on purpose |
| No browser notification, only toasts | Normal while the tab is on screen | Browser notifications only show when the tab is hidden, and only if you allowed them in Settings |
| `npm test` fails with `reading config`, or with `no tests` | You ran it from **Git Bash** | Run it from **PowerShell** or the normal VS Code terminal (both folders) |
| Server `npm test` sits at the start for minutes the first time | No MongoDB is installed, so it is downloading one for the tests | Wait once; it is kept in `C:\Users\<you>\.cache\mongodb-binaries`. With MongoDB Community Server installed it uses that instead. (`npm install` never downloads it) |

After you change `server/.env`, stop the server (`Ctrl + C`) and start it again. It reads the file only when it starts.

---

## First-time setup (only on a new PC)

Skip this on your own PC: it is already set up.

1. Install **Node.js 24**, **Git** and **MongoDB Community Server**.
2. Get the code:
   ```
   git clone https://github.com/shashindu007/MapMyDay.git
   cd MapMyDay
   ```
3. Install the server packages and create its settings file:
   ```
   cd server
   npm install
   copy .env.example .env
   ```
4. Open `server/.env` and set `JWT_SECRET` to a long random text. Make one with:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   The file should look like this:
   ```
   PORT=3010
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/mapmyday
   JWT_SECRET=<your long random text>
   CORS_ORIGIN=http://localhost:5173
   ```
5. Install the client packages and create its settings file:
   ```
   cd ..\client
   npm install
   copy .env.example .env
   ```
   `client/.env` should contain `VITE_API_URL=http://localhost:3010/api`.

Then follow **Run it** above.

## Other useful commands
| Where | Command | What it does |
|---|---|---|
| `server/` | `npm start` | Runs the server without auto-restart |
| `server/` | `npm test` | Runs the server tests (accounts, ownership, the schedule save, security, limits, money). Uses its own throwaway database, never yours, and needs no running server. Use PowerShell, not Git Bash. About a minute |
| `client/` | `npm test` | Runs the Vitest tests (timer and reminder rules). Use PowerShell, not Git Bash |
| `client/` | `npm run lint` | Checks the client code for mistakes (oxlint) |
| `client/` | `npm run build` | Builds the website for hosting into `client/dist` |
| `client/` | `npm run preview` | Shows the built website on your PC |

What each server test file checks is in `server/tests/README.md`.

## Check that it is ready to host (Step 6.1)

The hosts start from a **fresh copy** of GitHub, with only the files in Git. This copies the code into a
new folder (your own folder is not touched) and does what the hosts will do. `git clone` takes `main`,
so do it after the Step 6.1 pull request is merged:

```
cd C:\Users\shashindu\Shashindu_projects
git clone https://github.com/shashindu007/MapMyDay.git mapmyday-fresh
cd mapmyday-fresh\client
npm ci
npm run build
cd ..\server
npm ci --omit=dev
```

- `npm ci` installs exactly what `package-lock.json` lists. It fails if the lock file is out of date.
- The client build ends with `✓ built`, and `client\dist` holds `index.html`, `assets`, `_headers` and `_redirects`.
- `--omit=dev` is Render's build command: only the packages the live server needs (no test packages).
- Both `package.json` files say `"engines": { "node": ">=24" }`. Check yours with `node -v`.

Delete the `mapmyday-fresh` folder afterwards.

Before Step 6.4: `connect-src` in `client/public/_headers` names `https://mapmyday-api.onrender.com`.
Name the Render service **mapmyday-api** in Step 6.3. If Render gives a different address, change that
line (and `VITE_API_URL` on Cloudflare) to match, or the browser blocks every API call.

## Safety rules
- **Never upload `.env` files.** `.gitignore` already keeps them out of Git. Only `.env.example` (fake values) is uploaded.
- **Never share your `JWT_SECRET`.** Anyone who has it can make fake login tokens.
- Test accounts stay in your local database. That is normal.
