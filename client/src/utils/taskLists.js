// MapMyDay · client/src/utils/taskLists.js
// The two task lists, today's and the Tasks page's, and how a change reaches both. Pure functions.
// BUG-008 · docs/bugs/BUG-008-tasks-page-shows-only-today.md

// today: the tasks of today. The Today page and the reminders use it, and the reminders run on every page.
// log:   what the Tasks page asked for (its last 7 days).
// They were ONE list before. Both parts of the app loaded into it, so the last one to ask removed
// the tasks of the other. Now a load fills only its own list, and a change goes into both.
export const NO_TASKS = { today: [], log: [] };

const both = (lists, change) => ({ today: change(lists.today), log: change(lists.log) });

export const taskListsReducer = (lists, action) => {
  switch (action.type) {
    case 'loaded': // list: 'today' or 'log'
      return { ...lists, [action.list]: action.tasks };
    case 'added': // new, or the same one again: the same answer can arrive twice
      return both(lists, (tasks) => [action.task, ...tasks.filter((t) => t.id !== action.task.id)]);
    case 'changed': // only where it already is
      return both(lists, (tasks) => tasks.map((t) => (t.id === action.task.id ? action.task : t)));
    case 'deleted':
      return both(lists, (tasks) => tasks.filter((t) => t.id !== action.id));
    default:
      throw new Error(`Unknown task change: ${action.type}`);
  }
};
