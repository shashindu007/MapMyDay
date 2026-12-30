// MapMyDay · server/src/routes/taskRoutes.js
// /api/tasks routes.
// Steps 2.7, 5.6 · Weeks 2, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body, param, query } = require('express-validator');
const {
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
} = require('../controllers/taskController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { PRIORITIES, STATUSES, TIME, MINUTES_IN_A_DAY } = require('../models/Task');
const { YEARS_TEXT, isRealDate } = require('../utils/dates');

const BULK_LIMIT = 100;

// ---------- Body rules (create and update) ----------

// isString() first: an object like { "$gt": "" } must never reach a database query.
const titleRule = (optional = false) =>
  (optional ? body('title').optional() : body('title'))
    .isString().withMessage('Title is required').bail()
    .trim()
    .isLength({ min: 1, max: 255 }).withMessage('Title must be 1 to 255 characters');

const textRule = (name, label, max) =>
  body(name)
    .optional()
    .isString().withMessage(`${label} must be text`).bail()
    .trim()
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);

// Only a value from the list is accepted.
const choiceRule = (chain, label, choices) => {
  const message = `${label} must be one of: ${choices.join(', ')}`;
  return chain.isString().withMessage(message).bail().isIn(choices).withMessage(message);
};

// { values: 'null' }: the field may be left out, or sent as null to clear it.
const dateRule = () =>
  body('scheduled_date')
    .optional({ values: 'null' })
    .custom(isRealDate).withMessage(`Date must be a real day like 2026-11-11, ${YEARS_TEXT}`);

const timeRule = () =>
  body('scheduled_time')
    .optional({ values: 'null' })
    .isString().withMessage('Time must look like 09:30').bail()
    .matches(TIME).withMessage('Time must look like 09:30');

const minutesRule = (name, label, min) =>
  body(name)
    .optional({ values: 'null' })
    .isInt({ min, max: MINUTES_IN_A_DAY }).withMessage(`${label} must be a whole number from ${min} to ${MINUTES_IN_A_DAY}`)
    .toInt();

const taskRules = (isUpdate) => [
  titleRule(isUpdate),
  textRule('description', 'Description', 2000),
  textRule('category', 'Category', 100),
  choiceRule(body('priority').optional(), 'Priority', PRIORITIES),
  choiceRule(body('status').optional(), 'Status', STATUSES),
  dateRule(),
  timeRule(),
  minutesRule('duration_minutes', 'Duration', 1),
  minutesRule('actual_duration_minutes', 'Actual duration', 0),
];

// ---------- Query rules (the filters on GET /) ----------

const dateQueryRule = (name) =>
  query(name).optional().custom(isRealDate).withMessage(`${name} must be a real day like 2026-11-11, ${YEARS_TEXT}`);

// ?page= is on every list route.
const pageRule = () => query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('Page must be a whole number from 1');

// Only plain text values, and only known statuses and priorities, can reach the database query.
const listRules = [
  choiceRule(query('status').optional(), 'Status', STATUSES),
  choiceRule(query('priority').optional(), 'Priority', PRIORITIES),
  query('category').optional().isString().withMessage('Category must be text').bail().isLength({ max: 100 }).withMessage('Category is too long'),
  dateQueryRule('scheduled_date'),
  dateQueryRule('date_from'),
  dateQueryRule('date_to'),
  dateQueryRule('completed_from'),
  pageRule(),
  validate,
];

// ---------- Other rules ----------

// A MongoDB id is 24 letters and digits. Anything else cannot be a real id.
const idRule = () => param('id').isMongoId().withMessage('Invalid id');

const bulkDeleteRules = [
  body('ids').isArray({ min: 1, max: BULK_LIMIT }).withMessage(`ids must be a list of 1 to ${BULK_LIMIT} ids`),
  // isString() first: an item like ["<id>"] (a list inside the list) must not pass as an id.
  body('ids.*').isString().withMessage('Invalid id').bail().isMongoId().withMessage('Invalid id'),
  validate,
];

const router = express.Router();

// Every task route needs a logged-in user.
router.use(requireAuth);

// The fixed paths come before '/:id'. Otherwise Express would read "today" as an id.
router.get('/', listRules, listTasks);
router.get('/today', pageRule(), validate, todayTasks);
router.get('/week', pageRule(), validate, weekTasks);
router.get('/upcoming', pageRule(), validate, upcomingTasks);
router.post('/bulk-delete', bulkDeleteRules, bulkDeleteTasks);
router.post('/', taskRules(false), validate, createTask);

router.get('/:id', idRule(), validate, getTask);
router.put('/:id', idRule(), taskRules(true), validate, updateTask);
router.delete('/:id', idRule(), validate, deleteTask);
router.patch('/:id/status', idRule(), choiceRule(body('status'), 'Status', STATUSES), validate, updateTaskStatus);
router.patch('/:id/complete', idRule(), validate, completeTask);

module.exports = router;
