// MapMyDay · server/src/routes/authRoutes.js
// /api/auth routes with their limiters and validation rules.
// Steps 1.7, 1.9, 1.10, 4.7, 5.5 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body } = require('express-validator');
const { register, login, me, updateProfile, changePassword, logout, getPhoto, savePhoto, deletePhoto } = require('../controllers/authController');
const { photoProblem } = require('../utils/photo');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { registerLimiter, loginLimiter } = require('../middleware/rateLimit');
const { CURRENCIES } = require('../models/User');

// optional: the field may be left out, as in update-profile. If it is sent, it is still checked.
const field = (name, optional) => (optional ? body(name).optional() : body(name));

// isString() first: an object like { "$gt": "" } must never reach a database query.
// Only trim and lowercase: normalizeEmail() would also drop dots from Gmail addresses.
const emailRule = (optional = false) =>
  field('email', optional)
    .isString().withMessage('Email is required').bail()
    .trim().toLowerCase()
    .isEmail().withMessage('Enter a valid email')
    .isLength({ max: 254 }).withMessage('Email is too long');

const nameRule = (optional = false) =>
  field('name', optional)
    .isString().withMessage('Name is required').bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters');

// Optional. The User model checks that it is a real timezone.
const timezoneRule = () => body('timezone').optional().isString().withMessage('Timezone must be text').trim();

// Optional. One of the 10 codes, in capitals, like 'LKR'.
const currencyMessage = `Currency must be one of: ${CURRENCIES.join(', ')}`;
const currencyRule = () =>
  body('currency').optional().isString().withMessage(currencyMessage).bail().isIn(CURRENCIES).withMessage(currencyMessage);

const textRule = (name, label, max) =>
  body(name)
    .optional()
    .isString().withMessage(`${label} must be text`).bail()
    .trim()
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);

// bcrypt only reads the first 72 bytes, so a longer password would be cut without telling anyone.
const newPasswordRule = (name) =>
  body(name)
    .isString().withMessage('Password is required').bail()
    .isLength({ min: 8 }).withMessage('Password must be 8 to 72 characters')
    .custom((value) => Buffer.byteLength(value) <= 72).withMessage('Password must be 8 to 72 characters');

// For a password we only compare with bcrypt, so no length rule: just "a non-empty string".
const passwordGivenRule = (name, message) =>
  body(name).isString().withMessage(message).bail().notEmpty().withMessage(message);

const registerRules = [
  nameRule(),
  emailRule(),
  newPasswordRule('password'),
  timezoneRule(),
  currencyRule(),
  validate,
];

// Notification settings: every part optional, every part checked. strict: only true or false,
// not 'yes' or 1. Unknown keys are not an error; the controller copies only the known ones.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const NP = 'notification_preferences';
const flag = (name) => body(`${NP}.${name}`).optional().isBoolean({ strict: true }).withMessage('Must be on or off (true or false)');
const timeAt = (name) =>
  body(`${NP}.${name}`).optional().isString().withMessage('Time must look like 09:30').bail().matches(TIME).withMessage('Time must look like 09:30');
const notificationRules = [
  body(NP).optional().isObject().withMessage('Notification settings must be an object'),
  flag('enabled'),
  body(`${NP}.lead_minutes`).optional().isInt({ min: 0, max: 120 }).withMessage('Minutes before must be a whole number from 0 to 120').toInt(),
  flag('notify_on_start'),
  flag('notify_on_end'),
  flag('daily_digest'),
  timeAt('digest_time'),
  body(`${NP}.quiet_hours`).optional().isObject().withMessage('Quiet hours must be an object'),
  flag('quiet_hours.enabled'),
  timeAt('quiet_hours.start'),
  timeAt('quiet_hours.end'),
  flag('browser_push'),
];

// Every field is optional: send only what changes. An empty string clears bio, phone or location.
const profileRules = [
  nameRule(true),
  emailRule(true),
  timezoneRule(),
  currencyRule(),
  textRule('bio', 'Bio', 500),
  textRule('phone', 'Phone', 30)
    .matches(/^[0-9+\-() ]*$/).withMessage('Phone can only have digits, spaces and + - ( )'),
  textRule('location', 'Location', 100),
  ...notificationRules,
  validate,
];

const loginRules = [emailRule(), passwordGivenRule('password', 'Password is required'), validate];

const changePasswordRules = [
  passwordGivenRule('currentPassword', 'Current password is required'),
  newPasswordRule('newPassword'),
  validate,
];

const router = express.Router();

// Limiter first, so bad requests count too. Then the rules, then the controller.
router.post('/register', registerLimiter, registerRules, register);
router.post('/login', loginLimiter, loginRules, login);
router.get('/me', requireAuth, me);
router.put('/update-profile', requireAuth, profileRules, updateProfile);
// Same failed-password limiter as login, so a stolen token cannot be used to guess the current password.
router.put('/change-password', loginLimiter, requireAuth, changePasswordRules, changePassword);
router.post('/logout', requireAuth, logout);

// Step 5.5: the photo. app.js gives PUT /profile-photo (and only it) a 300 KB body limit.
// The rule throws its own message, so the form shows exactly what is wrong.
const photoRules = [
  body('profile_image').custom((value) => {
    const problem = photoProblem(value);
    if (problem) throw new Error(problem);
    return true;
  }),
  validate,
];
router.get('/profile-photo', requireAuth, getPhoto);
router.put('/profile-photo', requireAuth, photoRules, savePhoto);
router.delete('/profile-photo', requireAuth, deletePhoto);

module.exports = router;
