// MapMyDay · server/src/controllers/scheduleController.js
// Reads requests for slots and calls scheduleService. A slot status change also updates its routine item.
// Steps 3.3, 3.6 · Week 3 · docs/FILE-STRUCTURE.md

const ScheduleTask = require('../models/ScheduleTask');
const AppError = require('../utils/AppError');
const { replaceDay, overlaps, applyStatus } = require('../services/scheduleService');
const { syncItemFromSlot } = require('../services/routineService');
const { userToday, addDays } = require('../utils/dates');
const { toMinutes, padTime } = require('../utils/time');
const { oneAtATime } = require('../utils/inTurn');

const NOT_FOUND = 'Slot not found';
const BY_START = { slot_start_time: 1 };

// The rules in scheduleRoutes.js have already checked and cleaned the input.

// One day's slots, sorted by start time.
const sendDay = async (req, res, date) => {
  const slots = await ScheduleTask.find({ user: req.user.id, scheduled_date: date }).sort(BY_START);
  res.json({ success: true, data: { date, slots } });
};

const getDay = (req, res) => sendDay(req, res, req.params.date);
// "Today" is the user's today, not the server's: see userToday().
const getToday = (req, res) => sendDay(req, res, userToday(req.user.timezone));
const getTomorrow = (req, res) => sendDay(req, res, addDays(userToday(req.user.timezone), 1));

// All slots between two dates (at most 31 days, checked in the routes). Dates are text,
// so "between" is a plain text comparison. The client groups them by date.
const getRange = async (req, res) => {
  const { start_date, end_date } = req.query;
  const slots = await ScheduleTask.find({
    user: req.user.id,
    scheduled_date: { $gte: start_date, $lte: end_date },
  }).sort({ scheduled_date: 1, slot_start_time: 1 });
  res.json({ success: true, data: { slots } });
};

// POST / with { date, slots } and PUT /:date with { slots } do the same thing:
// replace the whole day. replaceDay checks everything first, so a bad save changes nothing.
const saveDay = async (req, res) => {
  const date = req.params.date || req.body.date;
  const slots = await replaceDay(req.user.id, date, req.body.slots);
  res.json({ success: true, data: { date, slots } });
};

// The id AND the owner go in one query. Someone else's slot is simply "not found".
const findOwnSlot = async (req) => {
  const slot = await ScheduleTask.findOne({ _id: req.params.id, user: req.user.id });
  if (!slot) throw new AppError(404, NOT_FOUND);
  return slot;
};

// Only these fields can change on PATCH /tasks/:id. No scheduled_date: a slot stays on its day.
const EDIT_FIELDS = ['title', 'description', 'category', 'priority', 'slot_start_time', 'slot_end_time', 'actual_duration_minutes'];

const updateSlot = async (req, res) => {
  const body = req.body ?? {};
  const slot = await findOwnSlot(req);

  const updates = Object.fromEntries(EDIT_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  if (Object.keys(updates).length === 0 && body.status === undefined) throw new AppError(400, 'Nothing to update');

  // New times are padded ('9:5' -> '09:05') and must still make a real slot.
  if (updates.slot_start_time !== undefined) updates.slot_start_time = padTime(updates.slot_start_time);
  if (updates.slot_end_time !== undefined) updates.slot_end_time = padTime(updates.slot_end_time);
  slot.set(updates);
  if (!slot.slot_start_time || !slot.slot_end_time) throw new AppError(400, 'Times must look like 09:30');
  if (toMinutes(slot.slot_end_time) <= toMinutes(slot.slot_start_time)) {
    throw new AppError(400, 'The end must be after the start');
  }
  slot.duration_minutes = toMinutes(slot.slot_end_time) - toMinutes(slot.slot_start_time);

  // A moved slot must still fit between its neighbours on the same day.
  const timesChanged = body.slot_start_time !== undefined || body.slot_end_time !== undefined;
  if (timesChanged) {
    const siblings = await ScheduleTask.find({
      user: req.user.id,
      scheduled_date: slot.scheduled_date,
      _id: { $ne: slot._id },
    });
    const mine = { start: slot.slot_start_time, end: slot.slot_end_time };
    const hit = siblings.find((s) => overlaps(mine, { start: s.slot_start_time, end: s.slot_end_time }));
    if (hit) throw new AppError(400, `This would overlap "${hit.title}"`);
  }

  const statusChanged = body.status !== undefined && applyStatus(slot, body.status);
  await slot.save(); // save() runs all the schema rules
  if (statusChanged) await syncItemFromSlot(slot); // Step 3.6: tell the routine item, if there is one
  res.json({ success: true, data: { slot } });
};

const updateSlotStatus = async (req, res) => {
  const slot = await findOwnSlot(req);
  const statusChanged = applyStatus(slot, req.body.status);
  await slot.save();
  if (statusChanged) await syncItemFromSlot(slot); // Step 3.6: tell the routine item, if there is one
  res.json({ success: true, data: { slot } });
};

const deleteSlot = async (req, res) => {
  const slot = await ScheduleTask.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!slot) throw new AppError(404, NOT_FOUND);
  res.json({ success: true, message: 'Slot deleted' });
};

const clearDay = async (req, res) => {
  const result = await ScheduleTask.deleteMany({ user: req.user.id, scheduled_date: req.params.date });
  res.json({ success: true, data: { deleted: result.deletedCount } });
};

// One user's schedule requests run one after another (BUG-004). The reads wait too: in the middle
// of a save the day is empty for a moment, and an editor opened then could save that empty day.
module.exports = {
  getDay: oneAtATime(getDay),
  getToday: oneAtATime(getToday),
  getTomorrow: oneAtATime(getTomorrow),
  getRange: oneAtATime(getRange),
  saveDay: oneAtATime(saveDay),
  updateSlot: oneAtATime(updateSlot),
  updateSlotStatus: oneAtATime(updateSlotStatus),
  deleteSlot: oneAtATime(deleteSlot),
  clearDay: oneAtATime(clearDay),
};
