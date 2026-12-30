// MapMyDay · server/src/controllers/taskController.js
// Task CRUD, status changes, filters, bulk delete.
// Step 2.7, UI-09 · Week 2 · docs/FILE-STRUCTURE.md

const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const { userToday, addDays, weekRange } = require('../utils/dates');

const NOT_FOUND = 'Task not found';
const PAGE_SIZE = 100;

// Allow-list: only these can come from the body. user, completed_at or anything else is ignored.
const TASK_FIELDS = [
  'title',
  'description',
  'category',
  'priority',
  'status',
  'scheduled_date',
  'scheduled_time',
  'duration_minutes',
  'actual_duration_minutes',
];

const pick = (body, fields) =>
  Object.fromEntries(fields.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]));

// The rules in taskRoutes.js have already checked and cleaned req.query, req.params and req.body.

// One place for every list: adds the owner, cuts the answer into pages of 100, counts the total.
const sendTasks = async (req, res, filter, sort) => {
  const page = Number(req.query.page) || 1;
  const query = { ...filter, user: req.user.id }; // the owner is last, so no filter can replace it

  const [tasks, total] = await Promise.all([
    Task.find(query).sort(sort).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    Task.countDocuments(query),
  ]);
  res.json({ success: true, data: { tasks, page, pages: Math.ceil(total / PAGE_SIZE), total } });
};

const NEWEST_DAY_FIRST = { scheduled_date: -1, scheduled_time: 1, createdAt: -1 };
const OLDEST_DAY_FIRST = { scheduled_date: 1, scheduled_time: 1, createdAt: 1 };

const listTasks = (req, res) => {
  const { status, priority, category, scheduled_date, date_from, date_to, completed_from } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;

  // One exact day wins over a range. Dates are text like '2026-11-11', and text in that form sorts correctly.
  if (scheduled_date) {
    filter.scheduled_date = scheduled_date;
  } else if (date_from || date_to) {
    filter.scheduled_date = { ...(date_from && { $gte: date_from }), ...(date_to && { $lte: date_to }) };
  }
  // By the moment it was FINISHED, not the day it was planned for (UI-09). The day begins at 00:00 UTC.
  if (completed_from) filter.completed_at = { $gte: new Date(`${completed_from}T00:00:00Z`) };
  return sendTasks(req, res, filter, NEWEST_DAY_FIRST);
};

// "Today" is the user's today, not the server's: see userToday().
const todayTasks = (req, res) =>
  sendTasks(req, res, { scheduled_date: userToday(req.user.timezone) }, OLDEST_DAY_FIRST);

// This week, Sunday to Saturday.
const weekTasks = (req, res) => {
  const { start, end } = weekRange(userToday(req.user.timezone));
  return sendTasks(req, res, { scheduled_date: { $gte: start, $lte: end } }, OLDEST_DAY_FIRST);
};

// The next 7 days after today, without the tasks that are already finished or cancelled.
const upcomingTasks = (req, res) => {
  const today = userToday(req.user.timezone);
  const filter = {
    scheduled_date: { $gt: today, $lte: addDays(today, 7) },
    status: { $nin: ['completed', 'cancelled'] },
  };
  return sendTasks(req, res, filter, OLDEST_DAY_FIRST);
};

// The id AND the owner go in one query. Someone else's task is simply "not found".
const findOwnTask = async (req) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
  if (!task) throw new AppError(404, NOT_FOUND);
  return task;
};

const getTask = async (req, res) => {
  const task = await findOwnTask(req);
  res.json({ success: true, data: { task } });
};

const createTask = async (req, res) => {
  const fields = pick(req.body, TASK_FIELDS);
  // The owner comes from the token, never from the body.
  const task = await Task.create({
    ...fields,
    user: req.user.id,
    completed_at: fields.status === 'completed' ? new Date() : null,
  });
  res.status(201).json({ success: true, data: { task } });
};

// Every change to a task goes through here, so completed_at can never disagree with the status.
// We load the task first because we must know the old status. save() then runs all the schema rules.
const changeTask = async (req, res, updates) => {
  const task = await findOwnTask(req);
  const oldStatus = task.status;

  task.set(updates);
  if (task.status !== oldStatus) {
    task.completed_at = task.status === 'completed' ? new Date() : null;
  }
  await task.save();
  res.json({ success: true, data: { task } });
};

const updateTask = (req, res) => {
  const updates = pick(req.body, TASK_FIELDS);
  if (Object.keys(updates).length === 0) throw new AppError(400, 'Nothing to update');
  return changeTask(req, res, updates);
};

const updateTaskStatus = (req, res) => changeTask(req, res, { status: req.body.status });

const completeTask = (req, res) => changeTask(req, res, { status: 'completed' });

const deleteTask = async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!task) throw new AppError(404, NOT_FOUND);
  res.json({ success: true, message: 'Task deleted' });
};

// Ids that belong to someone else are skipped without a word: the owner is in the query here too.
const bulkDeleteTasks = async (req, res) => {
  const result = await Task.deleteMany({ _id: { $in: req.body.ids }, user: req.user.id });
  res.json({ success: true, data: { deleted: result.deletedCount } });
};

module.exports = {
  listTasks,
  todayTasks,
  weekTasks,
  upcomingTasks,
  getTask,
  createTask,
  updateTask,
  updateTaskStatus,
  completeTask,
  deleteTask,
  bulkDeleteTasks,
};
