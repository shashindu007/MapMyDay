// MapMyDay · server/src/controllers/analyticsController.js
// Summary, daily, weekly, monthly, trends, time management, focus sessions.
// Steps 4.2, 4.4 · Week 4 · docs/FILE-STRUCTURE.md

const FocusSession = require('../models/FocusSession');
const ScheduleTask = require('../models/ScheduleTask');
const Task = require('../models/Task');
const { applyStatus } = require('../services/scheduleService');
const { syncItemFromSlot } = require('../services/routineService');

const DUPLICATE_KEY = 11000; // MongoDB's error code when a unique index refuses a second copy
const { MINUTES_IN_A_DAY } = Task;

// The rules in analyticsRoutes.js have already checked and cleaned the input.

// A session that was already saved: send it back with what it changed, and change nothing again.
// The browser may have lost our first answer, so it needs the slot or task to update its screen.
const sendExisting = async (req, res, session) => {
  const [slot, task] = await Promise.all([
    session.schedule_task ? ScheduleTask.findOne({ _id: session.schedule_task, user: req.user.id }) : null,
    session.task ? Task.findOne({ _id: session.task, user: req.user.id }) : null,
  ]);
  res.json({ success: true, data: { session, slot, task, duplicate: true } });
};

// Bound mode: the slot the user focused on is done, and the focus time is added to it.
// Returns null when the slot is gone (deleted while the session waited offline).
const completeSlot = async (userId, slotId, focusedMinutes) => {
  const slot = await ScheduleTask.findOne({ _id: slotId, user: userId });
  if (!slot) return null;
  const statusChanged = applyStatus(slot, 'completed');
  // Added, not replaced: two sessions on one slot both count.
  slot.actual_duration_minutes = Math.min(MINUTES_IN_A_DAY, (slot.actual_duration_minutes ?? 0) + focusedMinutes);
  await slot.save();
  if (statusChanged) await syncItemFromSlot(slot); // Step 3.6: its routine item is done too
  return slot;
};

// Ad-hoc mode: the work becomes a completed task on that day, so it shows on Today and in the stats.
const createDoneTask = (userId, session) =>
  Task.create({
    user: userId,
    title: session.title,
    description: session.goal,
    category: session.category,
    status: 'completed',
    completed_at: new Date(),
    scheduled_date: session.date,
    scheduled_time: session.start_time,
    duration_minutes: session.actual_minutes,
    actual_duration_minutes: session.actual_minutes,
  });

// POST /api/analytics/focus-session
// Safe to send twice. The order of the steps is what makes it safe:
//   1. Write the session FIRST. Its client_id is unique, so a second copy fails here,
//      before it can complete a slot or create a task a second time.
//   2. Then complete the slot, or create the task.
//   3. If step 2 fails, remove the session again, so a later retry does all of it.
const saveFocusSession = async (req, res) => {
  const userId = req.user.id;
  const b = req.body;

  const existing = await FocusSession.findOne({ user: userId, client_id: b.client_id });
  if (existing) return sendExisting(req, res, existing);

  let session;
  try {
    session = await FocusSession.create({
      user: userId,
      client_id: b.client_id,
      date: b.date,
      start_time: b.start_time,
      end_time: b.end_time,
      duration_minutes: b.duration_minutes,
      target_minutes: b.target_minutes,
      actual_minutes: b.actual_minutes,
      // Decided here, not by the browser: one rule, in one place.
      status: b.actual_minutes >= b.target_minutes ? 'completed' : 'partial',
      title: b.title,
      category: b.category ?? '',
      goal: b.goal ?? '',
      tags: b.tags ?? [],
    });
  } catch (err) {
    // Two copies arrived at the same moment and the other one won. Answer like a repeat.
    if (err.code === DUPLICATE_KEY) {
      return sendExisting(req, res, await FocusSession.findOne({ user: userId, client_id: b.client_id }));
    }
    throw err;
  }

  try {
    let slot = null;
    let task = null;
    if (b.schedule_task) slot = await completeSlot(userId, b.schedule_task, session.actual_minutes);
    // No slot asked for, or it was deleted: keep the work anyway, as a completed task.
    if (!slot) task = await createDoneTask(userId, session);

    session.schedule_task = slot?._id ?? null;
    session.task = task?._id ?? null;
    await session.save();
    res.status(201).json({ success: true, data: { session, slot, task, duplicate: false } });
  } catch (err) {
    await FocusSession.deleteOne({ _id: session._id, user: userId });
    throw err;
  }
};

module.exports = { saveFocusSession };
