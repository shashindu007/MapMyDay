// MapMyDay · server/src/services/scheduleService.js
// normalizeSlots (pad, end after start, no overlap) and replaceDay: check everything first, then write. applyStatus.
// Steps 3.2, 4.2, 5.6 · Weeks 3, 4, 5 · docs/FILE-STRUCTURE.md

const ScheduleTask = require('../models/ScheduleTask');
const AppError = require('../utils/AppError');
const { toMinutes, padTime } = require('../utils/time');

// Only these fields of a slot may come from the caller. The routine fields are kept so that
// saving a day again does not break the link between a routine item and its slot (Step 3.6).
const SLOT_FIELDS = [
  'slot_start_time',
  'slot_end_time',
  'title',
  'description',
  'category',
  'priority',
  'status',
  'actual_duration_minutes',
  'routine_template',
  'routine_instance',
  'routine_item_id',
  'source',
];

const pick = (slot, fields) =>
  Object.fromEntries(fields.filter((f) => slot?.[f] !== undefined).map((f) => [f, slot[f]]));

// Two time ranges overlap when each one starts before the other ends.
// Touching is fine: 09:00-10:00 and 10:00-11:00 do not overlap.
const overlaps = (a, b) => a.start < b.end && b.start < a.end;

// Checks and cleans a whole day's slots WITHOUT touching the database.
// Throws AppError(400) naming the bad slot, so nothing is written when anything is wrong.
const normalizeSlots = (slots) => {
  const clean = slots.map((slot, i) => {
    const name = slot?.title ? `"${String(slot.title).slice(0, 40)}"` : `slot ${i + 1}`;

    // People type '9:5'; the database wants '09:05'. padTime also refuses times like '24:00'.
    const start = padTime(slot?.slot_start_time);
    const end = padTime(slot?.slot_end_time);
    if (!start || !end) throw new AppError(400, `${name}: times must look like 09:30`);
    if (toMinutes(end) <= toMinutes(start)) throw new AppError(400, `${name}: the end must be after the start`);

    return {
      ...pick(slot, SLOT_FIELDS),
      id: slot?.id, // only replaceDay uses it, to see which slot of the day this is (BUG-007)
      slot_start_time: start,
      slot_end_time: end,
      // The slot's length is always calculated, so it can never disagree with the times.
      duration_minutes: toMinutes(end) - toMinutes(start),
    };
  });

  // Sorted by start time, each slot only has to be checked against its neighbour.
  clean.sort((a, b) => a.slot_start_time.localeCompare(b.slot_start_time));
  for (let i = 1; i < clean.length; i++) {
    const prev = clean[i - 1];
    const cur = clean[i];
    if (overlaps(
      { start: prev.slot_start_time, end: prev.slot_end_time },
      { start: cur.slot_start_time, end: cur.slot_end_time },
    )) {
      throw new AppError(400, `"${prev.title}" and "${cur.title}" overlap`);
    }
  }
  return clean;
};

const completedAtFor = (status) => (status === 'completed' ? new Date() : null);

// A sent slot with the id of a slot in this day IS that slot (BUG-007). It keeps its id, because the
// focus timer, another tab and the reminders remember it. A field the request leaves out keeps its
// stored value, and completed_at changes only when the status changes.
const keepSlot = (old, sent) => {
  const merged = { ...pick(old, SLOT_FIELDS), ...sent };
  const sameStatus = merged.status === old.status;
  return {
    ...merged,
    _id: old._id,
    createdAt: old.createdAt,
    completed_at: sameStatus ? old.completed_at : completedAtFor(merged.status),
  };
};

// Replaces one day's slots. The order is the whole point:
// 1. normalizeSlots checks the times and overlaps, and throws before any write.
//    A slot that was in the day already stays the SAME slot: see keepSlot above.
// 2. Every slot is turned into a document and checked against ALL the schema rules (types,
//    lengths, lists), still before any write.
// 3. Only when the whole day is good: delete the old day and insert the new one.
// The old project deleted first and checked after, so a bad save erased the day. This cannot.
// Two saves at once could still mix in step 3, so the controller runs them one by one (utils/inTurn.js).
// (Step 5.6 added step 2: before it, a slot with actual_duration_minutes: [5] passed step 1,
// the old day was deleted, and THEN the insert failed, leaving the day empty.)
const replaceDay = async (userId, date, slots) => {
  const clean = normalizeSlots(slots);

  // The slots this user has on this day, by id. A sent id is only looked up HERE, never in the
  // database, so an id of another user or another day finds nothing and the slot is simply new.
  const oldSlots = await ScheduleTask.find({ user: userId, scheduled_date: date }).lean();
  const oldById = new Map(oldSlots.map((slot) => [String(slot._id), slot]));

  const docs = clean.map(({ id, ...slot }) => {
    const old = oldById.get(id);
    oldById.delete(id); // the same id sent twice: only the first one is that slot
    return new ScheduleTask({
      ...(old ? keepSlot(old, slot) : { ...slot, completed_at: completedAtFor(slot.status) }),
      user: userId, // the owner comes from the token, never from the body
      scheduled_date: date,
    });
  });
  // validate() throws Mongoose's ValidationError, which the error handler turns into a 400.
  await Promise.all(docs.map((doc) => doc.validate()));

  await ScheduleTask.deleteMany({ user: userId, scheduled_date: date });
  if (docs.length === 0) return [];
  return ScheduleTask.insertMany(docs);
};

// One place for every slot status change, so completed_at can never disagree with the status.
// Returns true when the status really changed, so the caller knows to tell the routine item.
// Used by the schedule routes and by a finished focus session (Step 4.2).
const applyStatus = (slot, status) => {
  if (slot.status === status) return false;
  slot.status = status;
  slot.completed_at = status === 'completed' ? new Date() : null;
  return true;
};

module.exports = { normalizeSlots, replaceDay, overlaps, applyStatus, SLOT_FIELDS };
