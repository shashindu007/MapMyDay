// MapMyDay · server/src/models/RoutineInstance.js
// One day's copy of a routine. Unique index { user, template, date }.
// Steps 3.5, 5.6 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { TIME } = require('./Task');
const { HEX_COLOR, DEFAULT_COLOR, COLOR_MESSAGE } = require('../utils/colors');
const { isRealDate } = require('../utils/dates');

// What can happen to one item on one day. A slot says 'missed'; an item says 'skipped'
// (utils/status.js translates between the two).
const ITEM_STATUSES = ['pending', 'in_progress', 'completed', 'skipped'];

// A copy of a template item, plus what happened to it today.
const instanceItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, maxlength: 100 }, // the same id as in the template
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 255 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    duration_minutes: { type: Number, default: null, min: 1, max: 1440 },
    start_time: { type: String, default: null, match: [TIME, 'Time must look like 06:30'] },
    end_time: { type: String, default: null, match: [TIME, 'Time must look like 06:30'] },
    order: { type: Number, default: 0 },
    status: { type: String, enum: ITEM_STATUSES, default: 'pending' },
    // The slot this item became in the day's schedule (only items with times get one).
    scheduled_task: { type: mongoose.Schema.Types.ObjectId, ref: 'ScheduleTask', default: null },
    // true once the item has had a slot. With no slot now, it means the user deleted that slot,
    // so the item is not placed again and the Today page hides it (BUG-003).
    slot_placed: { type: Boolean, default: false },
    completed_at: { type: Date, default: null },
  },
  { _id: false },
);

const routineInstanceSchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller and the service includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    template: { type: mongoose.Schema.Types.ObjectId, ref: 'RoutineTemplate', required: true },
    date: {
      type: String,
      required: true,
      validate: { validator: isRealDate, message: 'Date must be a real day like 2026-11-13' },
    },
    // Copied from the template, so the day still looks right even if the template changes later.
    name: { type: String, required: true, trim: true, maxlength: 100 },
    color: { type: String, default: DEFAULT_COLOR, match: [HEX_COLOR, COLOR_MESSAGE] },
    icon: { type: String, trim: true, maxlength: 50, default: '' },
    items: { type: [instanceItemSchema], default: [] },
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

// One copy per routine per day. Ten requests at the same moment can all try to create it;
// the upsert in routineService plus this index make sure exactly one wins.
routineInstanceSchema.index({ user: 1, template: 1, date: 1 }, { unique: true });

const RoutineInstance = mongoose.model('RoutineInstance', routineInstanceSchema);

module.exports = RoutineInstance;
module.exports.ITEM_STATUSES = ITEM_STATUSES;
