// MapMyDay · server/src/routes/authRoutes.js
// /api/auth routes with their limiters and validation rules.
// Steps 1.7, 1.9, 1.10, 4.7, 5.5 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body } = require('express-validator');
const { register, login, me } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { registerLimiter, loginLimiter } = require('../middleware/rateLimit');

// isString() first: an object like { "$gt": "" } must never reach a database query.
// Only trim and lowercase: normalizeEmail() would also drop dots from Gmail addresses.
const emailRule = () =>
  body('email')
    .isString().withMessage('Email is required').bail()
    .trim().toLowerCase()
    .isEmail().withMessage('Enter a valid email')
    .isLength({ max: 254 }).withMessage('Email is too long');

const registerRules = [
  body('name')
    .isString().withMessage('Name is required').bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters'),
  emailRule(),
  // bcrypt only reads the first 72 bytes, so a longer password would be cut without telling anyone.
  body('password')
    .isString().withMessage('Password is required').bail()
    .isLength({ min: 8 }).withMessage('Password must be 8 to 72 characters')
    .custom((value) => Buffer.byteLength(value) <= 72).withMessage('Password must be 8 to 72 characters'),
  // Optional. The User model checks that it is a real timezone.
  body('timezone').optional().isString().withMessage('Timezone must be text').trim(),
  validate,
];

const loginRules = [
  emailRule(),
  body('password')
    .isString().withMessage('Password is required').bail()
    .notEmpty().withMessage('Password is required'),
  validate,
];

const router = express.Router();

// Limiter first, so bad requests count too. Then the rules, then the controller.
router.post('/register', registerLimiter, registerRules, register);
router.post('/login', loginLimiter, loginRules, login);
router.get('/me', requireAuth, me);

module.exports = router;
