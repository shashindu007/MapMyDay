// MapMyDay · server/src/routes/analyticsRoutes.js
// /api/analytics routes.
// Steps 4.2, 4.4, 5.6 · Weeks 4, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body, param, query } = require('express-validator');
const {
  saveFocusSession,
  getSummary,
  getDaily,
  getWeekly,
  getMonthly,
  getTrends,
  getTimeManagement,
  getFocusInsights,
  getFocusSessions,
} = require('../controllers/analyticsController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { MAX_TAGS } = require('../models/FocusSession');
const { TIME, MINUTES_IN_A_DAY } = require('../models/Task');
const { addDays, isRealDate, userToday } = require('../utils/dates');

// The browser makes this id (crypto.randomUUID()). Only letters, digits, - and _.
const CLIENT_ID = /^[A-Za-z0-9_-]{8,64}$/;

// isString() first: an object like { "$gt": "" } must never reach a database query.
const textRule = (name, label, max, { optional = true } = {}) =>
  (optional ? body(name).optional() : body(name))
    .isString().withMessage(`${label} must be text`).bail()
    .trim()
    .isLength({ min: optional ? 0 : 1, max }).withMessage(optional ? `${label} must be at most ${max} characters` : `${label} must be 1 to ${max} characters`);

const minutesRule = (name, label) =>
  body(name)
    .isInt({ min: 1, max: MINUTES_IN_A_DAY }).withMessage(`${label} must be a whole number from 1 to ${MINUTES_IN_A_DAY}`)
    .toInt();

const timeRule = (name) => body(name).isString().withMessage('Times must look like 09:30').bail().matches(TIME).withMessage('Times must look like 09:30');

const focusSessionRules = [
  body('client_id').isString().withMessage('Invalid session id').bail().matches(CLIENT_ID).withMessage('Invalid session id'),
  // A session saved offline may be from an earlier day, but never from the future.
  // "Tomorrow" is allowed: just after midnight, the browser and server can disagree by a minute.
  body('date')
    .custom(isRealDate).withMessage('Date must be a real day like 2026-11-18').bail()
    .custom((date, { req }) => date <= addDays(userToday(req.user.timezone), 1)).withMessage('Date cannot be in the future'),
  timeRule('start_time'),
  timeRule('end_time'),
  minutesRule('target_minutes', 'Target'),
  minutesRule('actual_minutes', 'Focused time')
    .custom((actual, { req }) => actual <= Number(req.body.target_minutes)).withMessage('Focused time cannot be more than the target'),
  minutesRule('duration_minutes', 'Duration')
    .custom((duration, { req }) => duration >= Number(req.body.actual_minutes)).withMessage('Duration cannot be less than the focused time'),
  textRule('title', 'Title', 255, { optional: false }),
  textRule('category', 'Category', 100),
  textRule('goal', 'Goal', 200),
  body('tags').optional().isArray({ max: MAX_TAGS }).withMessage(`Tags must be a list of at most ${MAX_TAGS}`),
  textRule('tags.*', 'A tag', 30),
  // isString() first: on a list like ["<id>"], isMongoId() alone checks each item and lets it through.
  body('schedule_task').optional({ values: 'null' }).isString().withMessage('Invalid slot id').bail().isMongoId().withMessage('Invalid slot id'),
  validate,
];

// ---------------------------------------------------------------------------------------------
// Step 4.4: the read routes.
// ---------------------------------------------------------------------------------------------

// A year is the most any chart shows. More would be heavy for the free database.
const MAX_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;

// ?days=N, a whole number from 1 to 365. Missing -> the page's usual number.
// .default() runs first, so the controller always gets a number.
const daysRule = (usual) => [
  once(query('days').default(usual), 'days')
    .isInt({ min: 1, max: MAX_DAYS }).withMessage(`days must be a whole number from 1 to ${MAX_DAYS}`)
    .toInt(),
  validate,
];

// ?days=7&days=8 or ?days[]=7 turns the value into a LIST, and express-validator then checks each
// item of the list, so ['7'] would pass. One value only, before any other rule.
function once(chain, name) {
  return chain.not().isArray().withMessage(`${name} must be given once`).bail();
}

const realDate = (chain, name) => once(chain, name).custom(isRealDate).withMessage(`${name} must be a real day like 2026-11-18`);

const monthRule = [
  once(query('month').optional(), 'month')
    .isString().withMessage('month must look like 2026-11').bail()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('month must look like 2026-11'),
  validate,
];

const rangeRules = [
  realDate(query('start_date'), 'start_date'),
  realDate(query('end_date'), 'end_date'),
  query('end_date').custom((end, { req }) => {
    const days = (new Date(`${end}T00:00:00Z`) - new Date(`${req.query.start_date}T00:00:00Z`)) / DAY_MS + 1;
    return days >= 1 && days <= MAX_DAYS;
  }).withMessage(`The range must be 1 to ${MAX_DAYS} days, start before end`),
  validate,
];

const router = express.Router();

// Every analytics route needs a logged-in user. It also gives the rules above req.user.timezone.
router.use(requireAuth);

router.post('/focus-session', focusSessionRules, saveFocusSession);

router.get('/summary', getSummary);
router.get('/daily/:date', realDate(param('date'), 'Date'), validate, getDaily);
router.get('/weekly', realDate(query('date').optional(), 'date'), validate, getWeekly);
router.get('/monthly', monthRule, getMonthly);
router.get('/trends', daysRule(30), getTrends);
router.get('/time-management', daysRule(30), getTimeManagement);
router.get('/focus-insights', daysRule(14), getFocusInsights);
router.get('/focus-sessions', rangeRules, getFocusSessions);

module.exports = router;
