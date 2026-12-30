// MapMyDay · client/src/utils/focus.js
// Puts the keyboard focus on the title when the control that had it is gone.
// UI-15 · docs/design/UI-15-settings-and-states.md

// root: the page, or an open dialog. A heading takes the focus only with a tabindex; with -1, Tab
// still skips it. Gives back false when there is no title yet.
export const focusTitle = (root = document) => {
  const title = root.querySelector('h1') ?? (root === document ? null : root.querySelector('h2'));
  if (!title) return false;
  title.setAttribute('tabindex', '-1');
  title.focus();
  return true;
};
