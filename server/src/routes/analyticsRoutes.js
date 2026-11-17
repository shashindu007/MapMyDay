// MapMyDay · server/src/routes/analyticsRoutes.js
// /api/analytics routes.
// Steps 4.2, 4.4 · Week 4 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body } = require('express-validator');
const { saveFocusSession } = require('../controllers/analyticsController');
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
  body('schedule_task').optional({ values: 'null' }).isMongoId().withMessage('Invalid slot id'),
  validate,
];

const router = express.Router();

// Every analytics route needs a logged-in user. It also gives the rules above req.user.timezone.
router.use(requireAuth);

router.post('/focus-session', focusSessionRules, saveFocusSession);

module.exports = router;
