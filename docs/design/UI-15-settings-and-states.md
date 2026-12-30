# UI-15: Settings; loading, empty and error states

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-06 to UI-14 |
| **Files** | `client/src/pages/Settings.jsx` with new `client/src/components/settings/` and `client/src/hooks/useSettingsForm.js`; new `EmptyState.jsx`, `LoadError.jsx` and `PageGuard.jsx`, and `Spinner.jsx` in `client/src/components/common/`; new `client/src/api/slowServer.js` with tests, `client/src/hooks/useSlowServer.js`, `client/src/api/client.js`; new `client/src/utils/focus.js` and `pages.js`; `client/src/context/AuthContext.jsx`; all pages |

## Problem

- While Week loads, the title is gone and only a spinner is there. Then everything jumps.
- Empty pages are only a sentence.
- Render's free server sleeps. The first visit can take long, and the app does not say why.
- Settings is one long page.

## Design

- **Loading:** the title and the page frame are there at once. Only the content waits, and it takes the same room as later.
- **Empty:** a small map scene, one sentence, and one button to the next step. One component for all pages.
- **Error:** what happened, what is still safe, and **Try again**. Never a code.
- **Slow server:** after 5 seconds "Waking up the server. This can take up to a minute." This is also Step 6.5 of the plan.
- **Page not found:** unknown addresses open Today now. Keep that.
- **Settings:** four parts with a small menu: Profile, Region, Reminders, Password. Each keeps its own Save button.

## What changed while building

- **The app opens at once for a user who is logged in.** The menu and the page come from the saved login, and the server checks it at the same time. If the login has ended, Login opens as before.
- **Three parts for three states, used by every page:** `Spinner` with `Blank` panels that keep the room, `EmptyState`, and `LoadError`.
- **"Waking up the server" must be true.** If the server answered less than 15 minutes ago, it is not asleep. Then the words are "The server is slow to answer. Still waiting…".
- **Login and Register wake the server when they open,** so it starts while the user is still typing.
- **An error stays until a load works.** The page never says "nothing planned" when it does not know.
- **Old content is better than no content.** If a page was loaded before, it stays, with "Your week may be out of date" above it.
- **Each part of Settings has its own address,** like the tabs of Insights: `/settings`, `/settings/region`, `/settings/reminders`, `/settings/password`. What you typed in one part stays when you look at another, and a line says "Not saved yet: Profile."
- **Notifications are called Reminders now,** as in the bell. The switch for the streak is in Profile.
- **A page that breaks keeps the menu.** `PageGuard` shows the title and Try again instead of a white screen.
- **The scrollbar keeps its place,** so a short page and a long page start at the same point. Until our own fonts are there, the stand-in font is made to the same width.

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| After a refresh, the title and the menu were missing on every page until the server answered. With a sleeping server that was up to a minute | The page starts with the saved login |
| Server off, then Try again: Today said "No route for today yet" about a planned day, Week said "Rest day", and Tasks showed 0 | The error stays until a load works |
| After Try again the keyboard focus was lost on six pages | The button keeps it. When the card goes away, the title gets it |
| Offline, or after a new version was put online, opening Wallet or Insights could turn the whole app white | `PageGuard`. The Wallet is not a separate file any more |
| Coming back to the tab without internet made the loaded week disappear | It stays, with a note that it may be old |
| "Request failed (502)" | Words, and never a code |
| With the server off, Settings showed the old profile without a word. A save could then write over newer data | It asks the server first, and shows the error if there is no answer |
| The morning summary could say "nothing planned" when the day could not be loaded | It waits until the day is known |
| Calendar said "No open tasks" while it was still loading | It says nothing until it knows |
| The Save buttons lost the keyboard focus while saving | They keep it, and a second press does nothing |
| "Log out" did nothing while the app waited for a sleeping server | It opens Login at once, or after 3 seconds at most |

## Done when

- [x] The title never disappears while loading.
- [x] Nothing jumps when the content comes.
- [x] Every empty page has one next step.
- [x] With the server off, every page shows a clear message and Try again works.

## Small things that stay

- On the very first visit with a slow connection, words can move 2 or 3 pixels to the side once, when our own font arrives.
- On Windows, with a dialog open on a short page, the narrow strip for the scrollbar is not darkened.
- Real phones, Firefox and Safari were not tested. That is part of UI-16.

## How to test

1. Slow the network down in the browser tools (Slow 4G) and open each page.
2. Stop the server and open each page. Start it again and press Try again.
3. With the server stopped, refresh a page and wait: the title and the menu stay. The message about waking up needs a server that does not answer at all, such as the live one after 20 quiet minutes.
4. In Settings, type in Profile, open Region, and go back: your words are still there.
