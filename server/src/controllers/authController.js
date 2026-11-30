// MapMyDay · server/src/controllers/authController.js
// register, login, me, updateProfile (incl. notification settings and photo), changePassword, logout.
// Steps 1.7, 1.8, 1.10, 4.7, 5.5, 5.6 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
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

// The rules in authRoutes.js have already checked and cleaned req.body (strings, trimmed, lowercase email).
const register = async (req, res) => {
  const { name, email, password, timezone, currency } = req.body;
  if (await User.exists({ email })) throw new AppError(400, 'Email is already registered');

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ email, passwordHash, name, timezone, currency });
  sendAuth(res, 201, user);
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, LOGIN_FAILED);
  sendAuth(res, 200, user);
};

// requireAuth has already checked the token and loaded the user.
const me = (req, res) => res.json({ success: true, data: { user: req.user } });

// Allow-list: only these can change here. tokenVersion, passwordHash or anything else in the body is ignored.
const PROFILE_FIELDS = ['name', 'email', 'timezone', 'currency', 'bio', 'phone', 'location'];

// Amounts are stored as plain whole numbers, with no currency of their own. If the currency could
// change, LKR 19.99 (stored as 1999) would suddenly read as ¥1,999 or $19.99. So the currency may
// change only while the wallet is empty.
const CURRENCY_LOCKED = 'Currency cannot change while you have expenses or budgets';
const walletHasData = async (userId) =>
  Boolean((await Expense.exists({ user: userId })) || (await Budget.exists({ user: userId })));

// The notification settings that may change, as paths inside the user document.
const NOTIFICATION_FIELDS = [
  'enabled',
  'lead_minutes',
  'notify_on_start',
  'notify_on_end',
  'daily_digest',
  'digest_time',
  'quiet_hours.enabled',
  'quiet_hours.start',
  'quiet_hours.end',
  'browser_push',
];

// { lead_minutes: 15 } -> { 'notification_preferences.lead_minutes': 15 }.
// One dot path per sent field, so $set changes ONLY what was sent. Setting the whole object
// would quietly reset every setting the page did not send back to its default.
const notificationUpdates = (prefs) => {
  if (!prefs) return {};
  const pick = (path) => path.split('.').reduce((obj, key) => obj?.[key], prefs);
  return Object.fromEntries(
    NOTIFICATION_FIELDS.filter((path) => pick(path) !== undefined).map((path) => [`notification_preferences.${path}`, pick(path)]),
  );
};

const updateProfile = async (req, res) => {
  const body = req.body ?? {};
  const updates = {
    ...Object.fromEntries(PROFILE_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]])),
    ...notificationUpdates(body.notification_preferences),
  };
  if (Object.keys(updates).length === 0) throw new AppError(400, 'Nothing to update');

  if (updates.currency && updates.currency !== req.user.currency && (await walletHasData(req.user.id))) {
    throw new AppError(400, CURRENCY_LOCKED, [{ field: 'currency', message: CURRENCY_LOCKED }]);
  }

  if (updates.email && updates.email !== req.user.email && (await User.exists({ email: updates.email }))) {
    throw new AppError(400, 'Email is already registered');
  }

  // runValidators: the schema rules (lengths, real timezone) also apply to updates, not only to create().
  const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { returnDocument: 'after', runValidators: true });
  res.json({ success: true, data: { user } });
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const { passwordHash } = await User.findById(req.user.id).select('+passwordHash');

  // 400, not 401: the website treats every 401 as "logged out", and a typo should not log anyone out.
  if (!(await bcrypt.compare(currentPassword, passwordHash))) {
    throw new AppError(400, 'Current password is wrong', [{ field: 'currentPassword', message: 'Current password is wrong' }]);
  }
  if (newPassword === currentPassword) {
    throw new AppError(400, 'New password must be different', [{ field: 'newPassword', message: 'New password must be different' }]);
  }

  // One atomic update: the new hash, and tokenVersion + 1 so every old token stops working.
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { passwordHash: await bcrypt.hash(newPassword, BCRYPT_ROUNDS) }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after', runValidators: true },
  );
  // A new token with the new tokenVersion, so this device stays logged in.
  sendAuth(res, 200, user);
};

// ---------- Step 5.5: the profile photo ----------
// Its own routes, not update-profile: a photo is up to 200 KB, and every other request may only be
// 100 KB (app.js). Only PUT /profile-photo gets the bigger limit.

// GET /api/auth/profile-photo -> { profile_image } ('' when there is none)
const getPhoto = async (req, res) => {
  const user = await User.findById(req.user.id).select('+profile_image');
  res.json({ success: true, data: { profile_image: user.profile_image } });
};

// PUT /api/auth/profile-photo { profile_image } -> { user }. authRoutes.js has checked the photo.
const savePhoto = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { profile_image: req.body.profile_image, photo_updated_at: new Date() } },
    { returnDocument: 'after', runValidators: true },
  );
  res.json({ success: true, data: { user } }); // the user WITHOUT the photo: the browser already has it
};

// DELETE /api/auth/profile-photo -> { user }
const deletePhoto = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, { $set: { profile_image: '', photo_updated_at: null } }, { returnDocument: 'after', runValidators: true });
  res.json({ success: true, data: { user } });
};

// A JWT cannot be deleted, so logout raises tokenVersion: this token, and the user's tokens on other devices, stop working.
const logout = async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } });
  res.json({ success: true, message: 'Logged out' });
};

module.exports = { register, login, me, updateProfile, changePassword, logout, getPhoto, savePhoto, deletePhoto };
