// MapMyDay · client/src/utils/pages.js
// The name of each page, for the browser tab and for a page that could not be opened.
// Step 5.8, UI-15 · docs/FILE-STRUCTURE.md

// With every tab called just "MapMyDay", someone with several tabs open, or a screen reader, cannot
// tell them apart (WCAG 2.4.2).
export const PAGE_TITLES = {
  '/login': 'Log in',
  '/register': 'Create your account',
  '/dashboard': 'Calendar',
  '/today': 'Today',
  '/week': 'Week',
  '/tasks': 'Tasks',
  '/routines': 'Routines',
  '/wallet': 'Wallet',
  '/analytics': 'Insights',
  '/focus': 'Focus',
  '/focus-metrics': 'Focus insights',
  '/settings': 'Settings',
  '/settings/region': 'Region settings',
  '/settings/reminders': 'Reminder settings',
  '/settings/password': 'Password settings',
};
