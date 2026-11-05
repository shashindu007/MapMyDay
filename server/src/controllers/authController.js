// MapMyDay · server/src/controllers/authController.js
// register, login, me, updateProfile (incl. notification settings and photo), changePassword, logout.
// Steps 1.7, 1.8, 1.10, 4.7, 5.5 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const BCRYPT_ROUNDS = 12;
const LOGIN_FAILED = 'Invalid email or password';

// Compared against when the email is unknown, so that answer takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const signToken = (user) =>
  jwt.sign({ sub: user.id, type: 'access', tv: user.tokenVersion }, env.JWT_SECRET, {
    expiresIn: '7d',
    algorithm: 'HS256',
  });

const sendAuth = (res, status, user) =>
  res.status(status).json({ success: true, data: { user, token: signToken(user) } });

// Plain strings only: an object like { "$gt": "" } would become a database query.
// Step 1.9 replaces this with express-validator rules.
const readCredentials = (body = {}) => {
  const { email, password } = body;
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw new AppError(400, 'Email and password are required');
  }
  return { email: email.trim().toLowerCase(), password };
};

const register = async (req, res) => {
  const { email, password } = readCredentials(req.body);
  // bcrypt only reads the first 72 bytes, so a longer password would be cut without telling anyone.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new AppError(400, 'Password must be 8 to 72 characters');
  }
  if (await User.exists({ email })) throw new AppError(400, 'Email is already registered');

  const { name, timezone } = req.body;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ email, passwordHash, name, timezone });
  sendAuth(res, 201, user);
};

const login = async (req, res) => {
  const { email, password } = readCredentials(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, LOGIN_FAILED);
  sendAuth(res, 200, user);
};

// requireAuth has already checked the token and loaded the user.
const me = (req, res) => res.json({ success: true, data: { user: req.user } });

module.exports = { register, login, me };
