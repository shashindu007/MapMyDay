// MapMyDay · server/src/routes/routineRoutes.js
// /api/routines routes.
// Steps 3.4, 3.5 · Week 3 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body, param, query } = require('express-validator');
const {
  listTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  activateTemplate,
  deleteTemplate,
  getDaily,
  updateInstanceItem,
  completeInstanceItem,
} = require('../controllers/routineController');
const { ITEM_STATUSES } = require('../models/RoutineInstance');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { RECURRENCE_TYPES } = require('../models/RoutineTemplate');
const { HEX_COLOR, COLOR_MESSAGE } = require('../utils/colors');
const { YEARS_TEXT, isRealDate } = require('../utils/dates');

const MAX_ITEMS = 30;

// isString() first: an object like { "$gt": "" } must never reach a database query.
const textRule = (name, label, max, { min = 0, optional = true } = {}) => {
  const chain = optional ? body(name).optional() : body(name);
  return chain
    .isString().withMessage(min > 0 ? `${label} is required` : `${label} must be text`).bail()
    .trim()
    .isLength({ min, max }).withMessage(`${label} must be ${min > 0 ? `${min} to ` : 'at most '}${max} characters`);
};

const timeRule = (name) =>
  body(name).optional({ values: 'null' }).isString().withMessage('Times must look like 06:30').bail().isLength({ max: 5 });

const recurrenceRules = [
  body('recurrence').optional().isObject().withMessage('Recurrence must be an object'),
  body('recurrence.type').optional().isString().bail().isIn(RECURRENCE_TYPES)
    .withMessage(`Recurrence must be one of: ${RECURRENCE_TYPES.join(', ')}`),
  body('recurrence.days_of_week').optional().isArray({ max: 7 }).withMessage('Days must be a list'),
  body('recurrence.days_of_week.*').isInt({ min: 0, max: 6 }).withMessage('Days must be 0 (Sunday) to 6 (Saturday)').toInt(),
  // The guide's check: a custom routine with no days would never run.
  body('recurrence').optional().custom((r) => r?.type !== 'custom' || (Array.isArray(r.days_of_week) && r.days_of_week.length > 0))
    .withMessage('Pick at least one day for a custom routine'),
  body('recurrence.start_date').optional({ values: 'null' }).custom(isRealDate).withMessage(`start_date must be a real day, ${YEARS_TEXT}`),
  body('recurrence.end_date').optional({ values: 'null' }).custom(isRealDate).withMessage(`end_date must be a real day, ${YEARS_TEXT}`),
  body('recurrence').optional().custom((r) => !r?.start_date || !r?.end_date || r.end_date >= r.start_date)
    .withMessage('The end date must not be before the start date'),
];

const itemRules = [
  body('items').optional().isArray({ max: MAX_ITEMS }).withMessage(`Items must be a list of at most ${MAX_ITEMS}`),
  body('items.*.id').optional({ values: 'null' }).isString().bail().isLength({ max: 100 }),
  textRule('items.*.title', 'Every item needs a title', 255, { min: 1, optional: false }),
  textRule('items.*.notes', 'Notes', 500),
  body('items.*.duration_minutes').optional({ values: 'null' }).isInt({ min: 1, max: 1440 })
    .withMessage('Duration must be 1 to 1440 minutes').toInt(),
  timeRule('items.*.start_time'),
  timeRule('items.*.end_time'),
];

const templateRules = (isUpdate) => [
  textRule('name', 'Name', 100, { min: 1, optional: isUpdate }),
  textRule('description', 'Description', 500),
  body('color').optional().isString().bail().trim().matches(HEX_COLOR).withMessage(COLOR_MESSAGE),
  textRule('icon', 'Icon', 50),
  body('is_active').optional().isBoolean().withMessage('is_active must be true or false').toBoolean(),
  ...recurrenceRules,
  ...itemRules,
  validate,
];

const idRule = () => param('id').isMongoId().withMessage('Invalid id');

const router = express.Router();

// Every routine route needs a logged-in user.
router.use(requireAuth);

router.get('/', query('active_only').optional().isIn(['true', 'false']).withMessage('active_only must be true or false'), validate, listTemplates);
router.post('/', templateRules(false), createTemplate);

// The fixed paths come before '/:id'. Otherwise Express would read "daily" as an id.
router.get(
  '/daily/:date',
  param('date').custom(isRealDate).withMessage(`Date must be a real day like 2026-11-13, ${YEARS_TEXT}`),
  validate,
  getDaily,
);

const itemIdRule = () => param('itemId').isString().bail().isLength({ min: 1, max: 100 }).withMessage('Invalid item id');

router.patch(
  '/instances/:id/items/:itemId/complete',
  idRule(),
  itemIdRule(),
  body('status').isString().bail().isIn(ITEM_STATUSES).withMessage(`Status must be one of: ${ITEM_STATUSES.join(', ')}`),
  validate,
  completeInstanceItem,
);
router.patch(
  '/instances/:id/items/:itemId',
  idRule(),
  itemIdRule(),
  textRule('title', 'Title', 255).isLength({ min: 1 }).withMessage('Title cannot be empty'),
  textRule('notes', 'Notes', 500),
  validate,
  updateInstanceItem,
);

router.get('/:id', idRule(), validate, getTemplate);
router.put('/:id', idRule(), templateRules(true), updateTemplate);
router.patch('/:id/activate', idRule(), body('is_active').optional().isBoolean().toBoolean(), validate, activateTemplate);
router.delete('/:id', idRule(), validate, deleteTemplate);

module.exports = router;
