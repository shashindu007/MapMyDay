# UI-06: Login and Register

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Login.jsx`, `client/src/pages/Register.jsx`, `client/src/App.css` |

## Problem

A small white box on an empty page. A new visitor does not learn what the app is or why to join. A wrong password can only be found by typing it again.

## Design

- **Wide screens:** two halves. On the left a course map with three checkpoints, which draws itself once: *Plan your day*, *Do it*, *See where your time went*. On the right the form.
- **Phones:** a short strip of the map above the form. The form must be visible without scrolling.
- A **Show** button inside the password box.
- Reuse `Contours` and `Checkpoint`. Use a fixed text instead of a date, so the map is always the same.
- Use only true sentences. No invented reviews and no user numbers.

## Done when

- [ ] A new visitor can say what the app does after 5 seconds.
- [ ] On a 360 x 640 phone the form and its button fit without scrolling.
- [ ] Show password works with the keyboard and has a clear name.
- [ ] Password managers still fill both forms.
- [ ] The map stands still with reduced motion on.

## How to test

1. Log in with a wrong password: the message is clear and the email stays.
2. Register a new account and land on Today.
