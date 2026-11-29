// MapMyDay · server/src/models/User.js
// User schema: email, passwordHash (select: false), name, timezone, currency, tokenVersion, notification settings, profile photo.
// Steps 1.6, 1.10, 4.7, 5.2, 5.5, 5.6 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');

// Intl throws a RangeError for a name it does not know, such as 'Mars/Base'.
const isRealTimezone = (timeZone) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
};

// The currencies a user can choose (Step 5.2). Every amount the user saves is a whole number of
// THIS currency's smallest unit, so the currency says how to read those numbers: 1999 is LKR 19.99, but ¥1,999.
const CURRENCIES = ['LKR', 'USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'SGD', 'AED'];
const DEFAULT_CURRENCY = 'LKR'; // the same as DEFAULT_CURRENCY in client/src/utils/money.js

// 'HH:MM', two digits. The same rule as in Task.js (not imported, so a model never needs another model).
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = (fallback) => ({ type: String, default: fallback, match: [TIME, 'Time must look like 09:30'] });

// Reminder settings (Step 4.7). The browser reads them and decides what to show; the server only
// keeps them, so they follow the user to every device. The same defaults as DEFAULT_PREFS in
// client/src/utils/notificationRules.js. _id: false: a settings object needs no id of its own.
const notificationSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    lead_minutes: { type: Number, default: 10, min: 0, max: 120 }, // "remind me N minutes before"; 0 = no early reminder
    notify_on_start: { type: Boolean, default: true },
    notify_on_end: { type: Boolean, default: true }, // the "Did you finish?" reminder
    daily_digest: { type: Boolean, default: false }, // the morning summary
    digest_time: time('08:00'),
    quiet_hours: {
      enabled: { type: Boolean, default: false },
      start: time('22:00'),
      end: time('07:00'),
    },
    browser_push: { type: Boolean, default: false }, // also show a system notification (needs the browser's permission)
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Hidden from every query unless asked for with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    timezone: {
      type: String,
      default: 'UTC',
      maxlength: 64, // the longest real name, 'America/Argentina/ComodRivadavia', is 32
      validate: { validator: isRealTimezone, message: 'Unknown timezone: {VALUE}' },
    },
    // Changing it is refused while the user has expenses or budgets (authController.updateProfile).
    currency: { type: String, enum: CURRENCIES, default: DEFAULT_CURRENCY },
    // Add 1 to cancel every token issued before.
    tokenVersion: { type: Number, default: 0 },
    // Optional profile text. An empty string clears a field.
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    // default: () => ({}) so every user has the whole settings object, filled with the defaults.
    notification_preferences: { type: notificationSchema, default: () => ({}) },
    // Step 5.5: the profile photo as text ('data:image/jpeg;base64,...'), up to 200 KB, checked by
    // utils/photo.js. select: false: like the password hash, NO query loads it unless it asks with
    // .select('+profile_image'). So the login guard, which reads the user on EVERY request, never
    // carries 200 KB around (guide Part 7: "not loaded on every request").
    profile_image: { type: String, default: '', select: false },
    // When the photo last changed, or null for no photo. Small, so it IS in every user object: the
    // browser knows whether there is a photo to fetch without fetching it.
    photo_updated_at: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        // Right after create() the hash is still on the document, so select: false is not enough.
        delete ret.passwordHash;
        // The same for the photo: a new account holds its default (''). The photo only ever leaves
        // the server through GET /api/auth/profile-photo.
        delete ret.profile_image;
        return ret;
      },
    },
  },
);

module.exports = mongoose.model('User', userSchema);
module.exports.CURRENCIES = CURRENCIES;
module.exports.DEFAULT_CURRENCY = DEFAULT_CURRENCY;
