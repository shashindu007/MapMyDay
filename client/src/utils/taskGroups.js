// MapMyDay · client/src/utils/taskGroups.js
// The three tabs of the Tasks page (to do, done, all) and the groups inside each. Pure functions.
// UI-09 · docs/design/UI-09-tasks.md

import { addDays, daysBetween, formatDay, wallTime } from './dates';

export const DONE_DAYS = 7; // "Done" is today and the 6 days before it

export const isOpen = (task) => task.status === 'pending' || task.status === 'in_progress';
export const isLate = (task, today) => isOpen(task) && Boolean(task.scheduled_date) && task.scheduled_date < today;

// The user's own day and time when the task was finished: 'YYYY-MM-DDTHH:MM'. The server stores the
// moment in UTC. A finished task without a moment falls back to the day it was planned for.
const doneAt = (task, timeZone) => (task.completed_at ? wallTime(timeZone, new Date(task.completed_at)) : `${task.scheduled_date ?? ''}T`);
export const doneTime = (task, timeZone) => doneAt(task, timeZone).slice(11);

// What to ask the server for. Open tasks of any day; what was finished lately, whenever it was
// planned; and the other tasks of these days (missed, cancelled).
// completed_from is a UTC day and the user's day can begin up to 14 hours earlier, so ask for one
// day more. splitTasks leaves out what is too old.
export const taskQueries = (today) => {
  const firstDay = addDays(today, -(DONE_DAYS - 1));
  return [
    { status: 'pending' },
    { status: 'in_progress' },
    { status: 'completed', completed_from: addDays(firstDay, -1) },
    { date_from: firstDay, date_to: today },
  ];
};

// { todo, done, all }: the tasks of each tab.
export const splitTasks = (tasks, today, timeZone) => {
  const firstDay = addDays(today, -(DONE_DAYS - 1));
  const inDays = (day) => day >= firstDay && day <= today;
  const todo = tasks.filter(isOpen);
  const done = tasks.filter((t) => t.status === 'completed' && inDays(doneAt(t, timeZone).slice(0, 10)));
  const shown = new Set([...todo, ...done]);
  return { todo, done, all: tasks.filter((t) => shown.has(t) || (t.scheduled_date && inDays(t.scheduled_date))) };
};

// Inside a day: by time, then the ones without a time, then by name.
const byTime = (a, b) => (a.scheduled_time ?? '99:99').localeCompare(b.scheduled_time ?? '99:99') || a.title.localeCompare(b.title);

// A row of { key, tasks }, one for each key, in the order the keys are first seen.
const groupBy = (tasks, keyOf) => {
  const groups = new Map();
  for (const task of tasks) {
    const key = keyOf(task);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(task);
  }
  return [...groups].map(([key, list]) => ({ key, tasks: list }));
};

const dayOf = (task) => task.scheduled_date ?? 'none';

// Late first (the oldest on top), then today and the later days, then the ones without a day.
export const groupTodo = (tasks, today) => {
  const order = (t) => t.scheduled_date ?? '9999-99-99';
  // The day decides, not isLate(): a task finished a moment ago stays in its group until it leaves the list.
  const sorted = [...tasks].sort((a, b) => order(a).localeCompare(order(b)) || byTime(a, b));
  return groupBy(sorted, (t) => (t.scheduled_date && t.scheduled_date < today ? 'late' : dayOf(t)));
};

// By the day it was finished, the newest first.
export const groupDone = (tasks, timeZone) => {
  const sorted = [...tasks].sort((a, b) => doneAt(b, timeZone).localeCompare(doneAt(a, timeZone)) || a.title.localeCompare(b.title));
  return groupBy(sorted, (t) => doneAt(t, timeZone).slice(0, 10));
};

// By the day it was planned for, the newest first. Without a day: last.
export const groupAll = (tasks) => {
  const order = (t) => t.scheduled_date ?? '';
  const sorted = [...tasks].sort((a, b) => order(b).localeCompare(order(a)) || byTime(a, b));
  return groupBy(sorted, dayOf);
};

// 'From yesterday', 'From Monday', or the whole date when it is a week or more ago.
export const fromWords = (day, today) => {
  const ago = daysBetween(day, today);
  if (ago === 1) return 'From yesterday';
  if (ago < 7) return `From ${new Intl.DateTimeFormat(undefined, { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))}`;
  return `From ${formatDay(day)}`;
};

// What changes when a task moves to today. A time that is already over would make the task late
// again at once, so it is taken away.
export const moveToToday = (task, now) => ({
  scheduled_date: now.slice(0, 10),
  ...(task.scheduled_time && task.scheduled_time < now.slice(11) && { scheduled_time: null }),
});
