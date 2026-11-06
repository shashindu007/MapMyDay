// MapMyDay · server/src/routes/authRoutes.js
// /api/auth routes with their limiters and validation rules.
// Steps 1.7, 1.9, 1.10, 4.7, 5.5 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body } = require('express-validator');
const { register, login, me, updateProfile, changePassword, logout } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { registerLimiter, loginLimiter } = require('../middleware/rateLimit');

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
  validate,
];

// Every field is optional: send only what changes. An empty string clears bio, phone or location.
const profileRules = [
  nameRule(true),
  emailRule(true),
  timezoneRule(),
  textRule('bio', 'Bio', 500),
  textRule('phone', 'Phone', 30)
    .matches(/^[0-9+\-() ]*$/).withMessage('Phone can only have digits, spaces and + - ( )'),
  textRule('location', 'Location', 100),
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

module.exports = router;
