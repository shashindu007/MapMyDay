// MapMyDay · server/src/middleware/rateLimit.js
// The general /api rate limit and the stricter register and login limits.
// Steps 1.4, 1.9 · Week 1 · docs/FILE-STRUCTURE.md

const rateLimit = require('express-rate-limit');

// At most 300 requests per IP address every 15 minutes.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

module.exports = { apiLimiter };
