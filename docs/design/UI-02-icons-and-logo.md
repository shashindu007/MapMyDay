# UI-02: Icons, logo, tab icon

| | |
|---|---|
| **Status** | Built on `feature/course-theme`, waiting for merge |
| **Do first** | UI-01 |
| **Files** | `client/src/components/common/Icon.jsx`, `client/public/favicon.svg`, `client/src/components/common/NotificationBell.jsx` |

## Problem

The bell was an emoji, which looks different on every device. Arrows and close marks were text. The tab icon was a purple lightning, the default of the build tool.

## Design

Our own icons in one style: a 24 px grid and a 2 px line. The logo is a route in the shape of an M on a yellow square, from the start point to the finish circle. The tab icon is the same drawing.

Use `<Icon name="today" />`. Icons are hidden from screen readers, so a button with only an icon needs an `aria-label`.

## Done when

- [x] No emoji or text mark is used as an icon.
- [x] The browser tab shows the new logo.
- [x] Every button with only an icon has a name for screen readers.

## How to test

1. Look at the bell, the calendar arrows and the close buttons, day and night.
