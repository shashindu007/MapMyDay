// MapMyDay · server/src/models/RoutineTemplate.js
// Routine with recurrence and embedded items.
// Step 3.4 · Week 3 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { TIME } = require('./Task');
const { isRealDate } = require('../utils/dates');

const RECURRENCE_TYPES = ['daily', 'weekdays', 'weekends', 'custom'];
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

// One step of a routine, such as "06:30 Exercise". Items are EMBEDDED: they live inside the
// template document, because an item is never needed without its routine.
// _id: false, because each item carries its own plain `id` (the daily copies point back to it).
const itemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, maxlength: 100 },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 255 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    duration_minutes: { type: Number, default: null, min: 1, max: 1440 },
    // Optional: an item with both times appears in the day's schedule as a slot (Step 3.6).
    start_time: { type: String, default: null, match: [TIME, 'Time must look like 06:30'] },
    end_time: { type: String, default: null, match: [TIME, 'Time must look like 06:30'] },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const realDateOrNull = {
  validator: (v) => v === null || isRealDate(v),
  message: 'Date must be a real day like 2026-11-13',
};

// On which days does this routine run?
const recurrenceSchema = new mongoose.Schema(
  {
    type: { type: String, enum: RECURRENCE_TYPES, default: 'daily' },
    // Only used when type is 'custom'. 0 is Sunday, 6 is Saturday.
    days_of_week: {
      type: [Number],
      default: [],
      validate: [
        { validator: (days) => days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6), message: 'Days must be 0 to 6' },
        // The guide's check: a custom routine with no days chosen would never run, so refuse it.
        { validator(days) { return this.type !== 'custom' || days.length > 0; }, message: 'Pick at least one day for a custom routine' },
      ],
    },
    // Optional first and last day the routine runs at all.
    start_date: { type: String, default: null, validate: realDateOrNull },
    end_date: { type: String, default: null, validate: realDateOrNull },
  },
  { _id: false },
);

const routineTemplateSchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    color: { type: String, default: '#3B82F6', match: [HEX_COLOR, 'Colour must look like #3B82F6'] },
    icon: { type: String, trim: true, maxlength: 50, default: '' },
    // Switched off: the routine keeps its items but creates no daily copies.
    is_active: { type: Boolean, default: true },
    recurrence: { type: recurrenceSchema, default: () => ({}) },
    items: { type: [itemSchema], default: [] },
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

routineTemplateSchema.index({ user: 1, name: 1 });

const RoutineTemplate = mongoose.model('RoutineTemplate', routineTemplateSchema);

module.exports = RoutineTemplate;
module.exports.RECURRENCE_TYPES = RECURRENCE_TYPES;
module.exports.HEX_COLOR = HEX_COLOR;
