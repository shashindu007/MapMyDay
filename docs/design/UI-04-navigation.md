# UI-04: Navigation, page names, start page

| | |
|---|---|
| **Status** | Built on `feature/course-theme`, waiting for merge |
| **Do first** | UI-02 |
| **Files** | `client/src/components/common/AppShell.jsx`, `client/src/App.jsx`, `Login.jsx`, `Register.jsx`, `Dashboard.jsx`, `Analytics.jsx` |

## Problem

- Login opened Dashboard, which does not say what to do now.
- "New task" at the top opened the day planner. The same words on Tasks opened a task form.
- On phones all links were behind "Menu".

## Design

| Screen | Navigation |
|---|---|
| Wide | A rail on the left: Today, Calendar, Week / Tasks, Routines / Wallet, Insights |
| Phone and small tablet | A bar at the bottom: Today, Calendar, **Plan day**, Tasks, More |

Login, the logo and unknown addresses open Today.

| Old name | New name | Address (not changed) |
|---|---|---|
| Dashboard | Calendar | `/dashboard` |
| Analytics | Insights | `/analytics` |
| New task (top button) | Plan day | - |

## Done when

- [x] Login opens Today.
- [x] One name means one action in the whole app.
- [x] On a phone every page is at most two presses away.
- [x] Old bookmarks still work.
- [x] The page you are on is marked with more than colour.

## How to test

1. Log in on a wide window, then make it narrow: the rail becomes the bar.
2. Open More, then press Escape: it closes and the focus is back on More.
