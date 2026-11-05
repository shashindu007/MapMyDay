// MapMyDay · server/src/middleware/rateLimit.js
// The general /api rate limit and the stricter register and login limits.
// Steps 1.4, 1.9 · Week 1 · docs/FILE-STRUCTURE.md

const rateLimit = require('express-rate-limit');

const MINUTE = 60 * 1000;

// Counts requests per IP address. Over the limit, the answer is 429 with our usual JSON shape.
const limiter = (windowMs, limit, message, options = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message },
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
