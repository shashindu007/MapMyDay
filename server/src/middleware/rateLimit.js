// MapMyDay · server/src/middleware/rateLimit.js
// The general /api rate limit and the stricter register and login limits.
// Steps 1.4, 1.9, 5.7 · Weeks 1, 5 · docs/FILE-STRUCTURE.md

const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const MINUTE = 60 * 1000;

// Step 5.7: the tests register dozens of users from one address (127.0.0.1), so with NODE_ENV=test
// the limits count nothing. env.NODE_ENV is read on EVERY request, not once, so
// tests/limits.test.js can switch them back on and prove that they work.
// The live site sets NODE_ENV=production (guide Part 8.3), so there the limits always count.
const inTests = () => env.NODE_ENV === 'test';

// Counts requests per IP address. Over the limit, the answer is 429 with our usual JSON shape.
const limiter = (windowMs, limit, message, options = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message },
    skip: inTests,
    ...options,
  });

const apiLimiter = limiter(15 * MINUTE, 300, 'Too many requests. Please try again later.');

// Counts every request, successful or not, so nobody can create hundreds of accounts.
const registerLimiter = limiter(60 * MINUTE, 10, 'Too many sign-ups from this network. Please try again in an hour.');

// Counts only failed logins: it stops password guessing without blocking someone who logs in correctly.
const loginLimiter = limiter(15 * MINUTE, 10, 'Too many failed logins. Please try again in 15 minutes.', {
  skipSuccessfulRequests: true,
});

module.exports = { apiLimiter, registerLimiter, loginLimiter };
