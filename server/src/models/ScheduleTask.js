// MapMyDay · server/src/models/ScheduleTask.js
// One time slot on one day. Unique index { user, scheduled_date, slot_start_time }.
// Steps 3.2, 5.6 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { PRIORITIES, STATUSES, TIME, MINUTES_IN_A_DAY } = require('./Task');
const { isRealDate } = require('../utils/dates');

// Where a slot came from: typed into the schedule editor, or built from a routine item (Step 3.6).
const SOURCES = ['schedule', 'routine'];

const scheduleTaskSchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scheduled_date: {
      type: String,
      required: true,
      validate: { validator: isRealDate, message: 'Date must be a real day like 2026-11-13' },
    },
    // Both times are required: a slot IS a piece of the day. (A task with no time stays in tasks.)
    slot_start_time: { type: String, required: true, match: [TIME, 'Time must look like 09:30'] },
    slot_end_time: { type: String, required: true, match: [TIME, 'Time must look like 09:30'] },
    // Same meaning as in Task.js.
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 255 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    category: { type: String, trim: true, maxlength: 100, default: '' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'pending' },
    duration_minutes: { type: Number, default: null, min: 1, max: MINUTES_IN_A_DAY },
    actual_duration_minutes: { type: Number, default: null, min: 0, max: MINUTES_IN_A_DAY },
    completed_at: { type: Date, default: null },
    // Filled when the slot was built from a routine item (Step 3.6), so the two can stay in step.
    routine_template: { type: mongoose.Schema.Types.ObjectId, ref: 'RoutineTemplate', default: null },
    routine_instance: { type: mongoose.Schema.Types.ObjectId, ref: 'RoutineInstance', default: null },
    routine_item_id: { type: String, maxlength: 100, default: null }, // the same limit as an item id
    source: { type: String, enum: SOURCES, default: 'schedule' },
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

// Two slots of one user on one day can never share a start time. The overlap check in
// scheduleService is the polite check; this index is the database's own guarantee.
scheduleTaskSchema.index({ user: 1, scheduled_date: 1, slot_start_time: 1 }, { unique: true });

const ScheduleTask = mongoose.model('ScheduleTask', scheduleTaskSchema);

module.exports = ScheduleTask;
module.exports.SOURCES = SOURCES;
