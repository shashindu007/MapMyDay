// MapMyDay · server/src/models/User.js
// User schema: email, passwordHash (select: false), name, timezone, currency, tokenVersion, notification settings, profile photo.
// Steps 1.6, 1.10, 4.7, 5.5 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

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
      validate: { validator: isRealTimezone, message: 'Unknown timezone: {VALUE}' },
    },
    // Add 1 to cancel every token issued before.
    tokenVersion: { type: Number, default: 0 },
    // Optional profile text. An empty string clears a field.
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    // default: () => ({}) so every user has the whole settings object, filled with the defaults.
    notification_preferences: { type: notificationSchema, default: () => ({}) },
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
        return ret;
      },
    },
  },
);

module.exports = mongoose.model('User', userSchema);
