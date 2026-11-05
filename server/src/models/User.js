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
