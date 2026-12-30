// MapMyDay · client/src/api/tasks.js
// Task requests.
// Step 2.8 · Week 2 · docs/FILE-STRUCTURE.md

import api from './client';

// The values the server accepts, with the words to show for each.
export const TASK_STATUSES = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  missed: 'Missed',
};

export const TASK_PRIORITIES = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// filters: any of status, priority, category, scheduled_date, date_from, date_to, completed_from, page.
// -> { tasks, page, pages, total }. The server sends at most 100 tasks per page.
export const listTasks = (filters) => api.get('/tasks', { params: filters }).then((body) => body.data);

// Every task that fits the filters, from all pages. For a page that COUNTS (Week, Calendar): with only
// the first 100, a busy month would show its first days as empty. -> [task, ...]
export const listAllTasks = async (filters) => {
  const first = await listTasks(filters);
  const others = Array.from({ length: first.pages - 1 }, (_, i) => listTasks({ ...filters, page: i + 2 }));
  return [first, ...(await Promise.all(others))].flatMap((answer) => answer.tasks);
};

// The next 7 days, without finished or cancelled tasks, soonest first. -> { tasks, ... }
export const upcomingTasks = () => api.get('/tasks/upcoming').then((body) => body.data);

// -> { task }
export const createTask = (fields) => api.post('/tasks', fields).then((body) => body.data);

// fields: only what changes. -> { task }
export const updateTask = (id, fields) => api.put(`/tasks/${id}`, fields).then((body) => body.data);

// -> { task }
export const updateTaskStatus = (id, status) =>
  api.patch(`/tasks/${id}/status`, { status }).then((body) => body.data);

export const deleteTask = (id) => api.delete(`/tasks/${id}`);
