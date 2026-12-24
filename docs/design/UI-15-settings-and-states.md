# UI-15: Settings; loading, empty and error states

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-06 to UI-14 |
| **Files** | `client/src/pages/Settings.jsx`, new `client/src/components/common/EmptyState.jsx`, `client/src/components/common/Spinner.jsx`, all pages |

## Problem

- While Week, Insights and Focus metrics load, the title is gone and only a spinner is there. Then everything jumps.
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

## Done when

- [ ] The title never disappears while loading.
- [ ] Nothing jumps when the content comes.
- [ ] Every empty page has one next step.
- [ ] With the server off, every page shows a clear message and Try again works.

## How to test

1. Slow the network down in the browser tools (Slow 4G) and open each page.
2. Stop the server and open each page.
