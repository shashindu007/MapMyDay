// MapMyDay · server/src/routes/scheduleRoutes.js
// /api/schedules routes.
// Steps 3.3, 5.6 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getDay,
  getToday,
  getTomorrow,
  getRange,
  saveDay,
  updateSlot,
  updateSlotStatus,
  deleteSlot,
  clearDay,
} = require('../controllers/scheduleController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { PRIORITIES, STATUSES } = require('../models/Task');
const { SOURCES } = require('../models/ScheduleTask');
const { YEARS_TEXT, isRealDate } = require('../utils/dates');

const MAX_SLOTS_PER_DAY = 50;
const MAX_RANGE_DAYS = 31;
const DAY_MS = 24 * 60 * 60 * 1000;

const realDate = (chain, name) => chain.custom(isRealDate).withMessage(`${name} must be a real day like 2026-11-13, ${YEARS_TEXT}`);

// isString() first: an object like { "$gt": "" } must never reach a database query.
const choiceRule = (chain, label, choices) => {
  const message = `${label} must be one of: ${choices.join(', ')}`;
  return chain.isString().withMessage(message).bail().isIn(choices).withMessage(message);
};

const textRule = (name, label, max, optional = true) => {
  const chain = optional ? body(name).optional() : body(name);
  return chain
    .isString().withMessage(`${label} must be text`).bail()
    .trim()
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);
};

// A time here only has to be short text; the schedule service pads it and refuses bad times with
// a message that names the slot, which is clearer than a plain field error for a whole list.
const timeRule = (name) =>
  body(name).isString().withMessage('Times must look like 09:30').bail().isLength({ max: 5 }).withMessage('Times must look like 09:30');

// The rules for every slot inside the slots list. 'slots.*' means "each item of the list".
const slotRules = [
  body('slots').isArray({ max: MAX_SLOTS_PER_DAY }).withMessage(`Slots must be a list of at most ${MAX_SLOTS_PER_DAY}`),
  body('slots.*.title')
    .isString().withMessage('Every slot needs a title').bail()
    .trim()
    .isLength({ min: 1, max: 255 }).withMessage('A slot title must be 1 to 255 characters'),
  // The id of a slot that is in the day already, so it stays the same slot (BUG-007). New slots have none.
  body('slots.*.id').optional({ values: 'null' }).isString().withMessage('Invalid slot id').bail().isMongoId().withMessage('Invalid slot id'),
  timeRule('slots.*.slot_start_time'),
  timeRule('slots.*.slot_end_time'),
  textRule('slots.*.description', 'Description', 2000),
  textRule('slots.*.category', 'Category', 100),
  choiceRule(body('slots.*.priority').optional(), 'Priority', PRIORITIES),
  choiceRule(body('slots.*.status').optional(), 'Status', STATUSES),
  body('slots.*.actual_duration_minutes').optional({ values: 'null' }).isInt({ min: 0, max: 1440 }).toInt(),
  // Kept only so that saving a day again does not cut a slot's link to its routine item (Step 3.6).
  // isString() first: on a list like ["<id>"], isMongoId() alone checks each item and lets it through.
  body('slots.*.routine_template').optional({ values: 'null' }).isString().withMessage('Invalid routine id').bail().isMongoId().withMessage('Invalid routine id'),
  body('slots.*.routine_instance').optional({ values: 'null' }).isString().withMessage('Invalid instance id').bail().isMongoId().withMessage('Invalid instance id'),
  body('slots.*.routine_item_id').optional({ values: 'null' }).isString().bail().isLength({ max: 100 }),
  choiceRule(body('slots.*.source').optional(), 'Source', SOURCES),
];

// A range longer than a month would be heavy for the free database, and no page needs one.
const rangeRules = [
  realDate(query('start_date'), 'start_date'),
  realDate(query('end_date'), 'end_date'),
  query('end_date').custom((end, { req }) => {
    const days = (new Date(`${end}T00:00:00Z`) - new Date(`${req.query.start_date}T00:00:00Z`)) / DAY_MS + 1;
    return days >= 1 && days <= MAX_RANGE_DAYS;
  }).withMessage(`The range must be 1 to ${MAX_RANGE_DAYS} days, start before end`),
  validate,
];

const idRule = () => param('id').isMongoId().withMessage('Invalid id');
const dateRules = [realDate(param('date'), 'Date'), validate];

const editRules = [
  idRule(),
  textRule('title', 'Title', 255).isLength({ min: 1 }).withMessage('Title cannot be empty'),
  textRule('description', 'Description', 2000),
  textRule('category', 'Category', 100),
  choiceRule(body('priority').optional(), 'Priority', PRIORITIES),
  choiceRule(body('status').optional(), 'Status', STATUSES),
  body('slot_start_time').optional().isString().withMessage('Times must look like 09:30'),
  body('slot_end_time').optional().isString().withMessage('Times must look like 09:30'),
  body('actual_duration_minutes').optional({ values: 'null' }).isInt({ min: 0, max: 1440 }).toInt(),
  validate,
];

const router = express.Router();

// Every schedule route needs a logged-in user.
router.use(requireAuth);

// The fixed paths come before '/:date'. Otherwise Express would read "today" as a date.
router.get('/today', getToday);
router.get('/tomorrow', getTomorrow);
router.get('/range', rangeRules, getRange);

// Both save routes replace a whole day, and the service checks everything before writing.
router.post('/', realDate(body('date'), 'Date'), slotRules, validate, saveDay);

// '/tasks/:id' is registered before '/:date', so "tasks" is never read as a date.
router.patch('/tasks/:id/status', idRule(), choiceRule(body('status'), 'Status', STATUSES), validate, updateSlotStatus);
router.patch('/tasks/:id', editRules, updateSlot);
router.delete('/tasks/:id', idRule(), validate, deleteSlot);

router.get('/:date', dateRules, getDay);
router.put('/:date', realDate(param('date'), 'Date'), slotRules, validate, saveDay);
router.delete('/:date', dateRules, clearDay);

module.exports = router;
