// MapMyDay · server/src/middleware/auth.js
// Reads the Bearer token, checks it (type and tokenVersion), and puts the user on req.user.
// Step 1.8 · Week 1 · docs/FILE-STRUCTURE.md

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const INVALID_TOKEN = 'Invalid token';

// Wrong signature, changed text, wrong secret or expired: jwt.verify throws for all of them.
const readPayload = (token) => {
  try {
    // Accept only the algorithm we sign with, so a token cannot choose a weaker one.
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new AppError(401, 'Session expired. Please log in again.');
    throw new AppError(401, INVALID_TOKEN);
  }
};

const requireAuth = async (req, res, next) => {
  const match = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '');
  if (!match) throw new AppError(401, 'Please log in');

  const payload = readPayload(match[1]);
  if (payload.type !== 'access') throw new AppError(401, INVALID_TOKEN);

  // Deleted account, or the password changed since this token was made (tokenVersion went up).
  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tv) throw new AppError(401, INVALID_TOKEN);

  req.user = user;
  next();
};

module.exports = { requireAuth };
