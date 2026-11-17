// MapMyDay · server/src/models/FocusSession.js
// One finished focus session.
// Step 4.2 · Week 4 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { TIME, MINUTES_IN_A_DAY } = require('./Task');
const { isRealDate } = require('../utils/dates');

// 'completed': the user focused for the whole planned time. 'partial': they finished early.
const FOCUS_STATUSES = ['completed', 'partial'];
const MAX_TAGS = 10;

const minutes = (min) => ({ type: Number, required: true, min, max: MINUTES_IN_A_DAY });

const focusSessionSchema = new mongoose.Schema(
  {
    // The owner. Every query includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Made by the browser when the timer starts. The same session sent twice (a retry after a
    // lost connection, or two tabs) has the same client_id, and the unique index below then
    // refuses the second copy. That is what makes "save" safe to repeat.
    client_id: { type: String, required: true, maxlength: 64 },
    // The user's own day and times, as text, like every other date in this app.
    date: {
      type: String,
      required: true,
      validate: { validator: isRealDate, message: 'Date must be a real day like 2026-11-18' },
    },
    start_time: { type: String, required: true, match: [TIME, 'Time must look like 09:30'] },
    end_time: { type: String, required: true, match: [TIME, 'Time must look like 09:30'] },
    // Three different numbers, all in whole minutes:
    duration_minutes: minutes(1), // on the clock, from start to end, pauses included
    target_minutes: minutes(1), // what the timer was set to
    actual_minutes: minutes(1), // really focused, pauses NOT included (the number charts add up)
    status: { type: String, enum: FOCUS_STATUSES, required: true },
    // What the session was for. Exactly one is set: the slot (bound mode) or the task it created (ad-hoc).
    schedule_task: { type: mongoose.Schema.Types.ObjectId, ref: 'ScheduleTask', default: null },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 255 },
    category: { type: String, trim: true, maxlength: 100, default: '' },
    goal: { type: String, trim: true, maxlength: 200, default: '' },
    tags: {
      type: [{ type: String, trim: true, maxlength: 30 }],
      default: [],
      validate: { validator: (list) => list.length <= MAX_TAGS, message: `At most ${MAX_TAGS} tags` },
    },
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

// The charts ask "this user's sessions for these days" (Step 4.4).
focusSessionSchema.index({ user: 1, date: 1 });
// One session per client_id per user: the database's own guard against saving twice.
focusSessionSchema.index({ user: 1, client_id: 1 }, { unique: true });

const FocusSession = mongoose.model('FocusSession', focusSessionSchema);

module.exports = FocusSession;
module.exports.FOCUS_STATUSES = FOCUS_STATUSES;
module.exports.MAX_TAGS = MAX_TAGS;
