// MapMyDay · server/src/models/Task.js
// Task schema: title, status, priority, scheduled_date, scheduled_time, durations, completed_at.
// Step 2.7 · Week 2 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { isRealDate } = require('../utils/dates');

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['pending', 'in_progress', 'completed', 'cancelled', 'missed'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // '00:00' to '23:59', always two digits
const MINUTES_IN_A_DAY = 24 * 60;

const taskSchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 255 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    // The category's name, not its id: a task keeps its label even if the category is deleted later.
    category: { type: String, trim: true, maxlength: 100, default: '' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'pending' },
    // The user's local day and time, stored as text. null means "no day" or "no time".
    scheduled_date: {
      type: String,
      default: null,
      // Mongoose also runs this rule for null, so "no day" must be allowed here by hand.
      validate: { validator: (v) => v === null || isRealDate(v), message: 'Date must be a real day like 2026-11-11' },
    },
    scheduled_time: { type: String, default: null, match: [TIME, 'Time must look like 09:30'] },
    duration_minutes: { type: Number, default: null, min: 1, max: MINUTES_IN_A_DAY },
    actual_duration_minutes: { type: Number, default: null, min: 0, max: MINUTES_IN_A_DAY },
    // Set by the controller when the status becomes 'completed', cleared when it leaves.
    completed_at: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// The usual question is "this user's tasks for these days", so the index starts with user, then the date.
taskSchema.index({ user: 1, scheduled_date: 1 });

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
module.exports.TIME = TIME;
module.exports.MINUTES_IN_A_DAY = MINUTES_IN_A_DAY;
