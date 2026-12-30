# UI-06: Login and Register

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Login.jsx`, `Register.jsx` and `Settings.jsx`, `client/src/App.jsx`, new `client/src/components/course/Welcome.jsx`, `client/src/components/common/PasswordInput.jsx` and `client/src/hooks/useAuthForm.js`, `client/src/components/common/Input.jsx`, `client/src/styles/base.css` |

## Problem

A small white box on an empty page. A new visitor does not learn what the app is or why to join. A wrong password can only be found by typing it again.

## Design

- **Wide screens:** two halves. On the left a course map with three checkpoints, which draws itself once: *Plan your day*, *Do it*, *See where your time went*. On the right the form.
- **Phones:** a short strip of the map above the form. The form must be visible without scrolling.
- A **Show** button inside the password box.
- Reuse `Contours` and `Checkpoint`. Use a fixed text instead of a date, so the map is always the same.
- Use only true sentences. No invented reviews and no user numbers.

## What changed while building

- **The map is around both forms.** Going from Login to Register changes only the form. The map stays, so it is drawn only once.
- **The height lines stop around the words,** as on a printed map. With lines through them, the small texts were hard to read.
- **The Show button is also in Settings,** in the three boxes for a new password.
- **A shown password goes back to dots when the form is sent.**
- **The styles are in `base.css`,** where the old ones were.

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| After a wrong password the keyboard focus was lost: the button was switched off while sending | The button keeps the focus. After the answer, the box to change is selected: just type again |
| An email typed on Login was gone after "Create one" | The email goes along to the other form. The password does not |
| Someone who opened Week without a login, and went to Register and back, landed on Today | The page they asked for is kept, with its `?tab=` too. A new account still starts on Today |

## Done when


- [ ] A new visitor can say what the app does after 5 seconds. (Not checked yet: ask someone who does not know the app.)
- [x] On a 360 x 640 phone the form and its button fit without scrolling.
- [x] Show password works with the keyboard and has a clear name.
- [ ] Password managers still fill both forms. (The boxes have the right names for it. Try it once with your own password manager.)
- [x] The map stands still with reduced motion on.

## How to test

1. Log in with a wrong password: the message is clear and the email stays.
2. Register a new account and land on Today.
3. Log out, open `/week`, type an email, go to Register and back, and log in: the email is still there, and you land on Week.
