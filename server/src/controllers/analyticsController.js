// MapMyDay · server/src/controllers/analyticsController.js
// Summary, daily, weekly, monthly, trends, time management, focus sessions.
// Steps 4.2, 4.4, 5.6 · Weeks 4, 5 · docs/FILE-STRUCTURE.md

const { matchedData } = require('express-validator');
const FocusSession = require('../models/FocusSession');
const ScheduleTask = require('../models/ScheduleTask');
const Task = require('../models/Task');
const { applyStatus } = require('../services/scheduleService');
const stats = require('../services/statsService');
const { userToday, weekRange, monthRange } = require('../utils/dates');
const { syncItemFromSlot } = require('../services/routineService');
const { oneAtATime } = require('../utils/inTurn');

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

// ---------------------------------------------------------------------------------------------
// Step 4.4: the read routes. The rules in analyticsRoutes.js have checked days, dates and month.
// The work is in statsService; these only pick the days and send the answer.
// ---------------------------------------------------------------------------------------------

const today = (req) => userToday(req.user.timezone);
// The CLEANED ?days (a number, with the default filled in). In Express 5 req.query cannot be
// changed, so express-validator keeps the cleaned values for us; matchedData() reads them.
const daysOf = (req) => matchedData(req, { locations: ['query'] }).days;
const send = (res, data) => res.json({ success: true, data });

// GET /api/analytics/summary  -> all-time totals
const getSummary = async (req, res) => send(res, await stats.summary(req.user.id));

// GET /api/analytics/daily/:date  -> one day: { date, total, completed, completion_rate, ... }
const getDaily = async (req, res) => {
  const { date } = req.params;
  const report = await stats.rangeReport(req.user.id, date, date);
  send(res, { ...report.days[0], focus_success_rate: report.totals.focus_success_rate });
};

// GET /api/analytics/weekly?date=2026-11-18  -> the Sunday-to-Saturday week holding that day (default: today)
const getWeekly = async (req, res) => {
  const { start, end } = weekRange(req.query.date ?? today(req));
  send(res, await stats.rangeReport(req.user.id, start, end));
};

// GET /api/analytics/monthly?month=2026-11  -> every day of that month (default: this month)
const getMonthly = async (req, res) => {
  const { start, end } = monthRange(req.query.month ?? today(req).slice(0, 7));
  send(res, await stats.rangeReport(req.user.id, start, end));
};

// GET /api/analytics/trends?days=30  -> exactly `days` rows, ending today, with completion_rate
const getTrends = async (req, res) => {
  const { from, to } = stats.lastDays(today(req), daysOf(req));
  send(res, await stats.rangeReport(req.user.id, from, to));
};

// GET /api/analytics/time-management?days=30  -> by_hour (24 rows) and by_category
const getTimeManagement = async (req, res) => {
  const { from, to } = stats.lastDays(today(req), daysOf(req));
  send(res, { from, to, ...(await stats.timeManagement(req.user.id, from, to, req.user.timezone)) });
};

// GET /api/analytics/focus-insights?days=14
const getFocusInsights = async (req, res) =>
  send(res, await stats.focusInsights(req.user.id, today(req), daysOf(req)));

// GET /api/analytics/focus-sessions?start_date=...&end_date=...  -> the raw sessions, oldest first.
// At most MAX_SESSIONS rows (Step 5.6, guide Part 7: "Lists have a maximum page size"): a year
// can hold any number of sessions. truncated: true says that there were more; ask for fewer days.
const MAX_SESSIONS = 1000;

const getFocusSessions = async (req, res) => {
  const { start_date: from, end_date: to } = req.query;
  // One more than the limit, only to learn whether there are more.
  const found = await FocusSession.find({ user: req.user.id, date: { $gte: from, $lte: to } })
    .sort({ date: 1, start_time: 1 })
    .limit(MAX_SESSIONS + 1);
  send(res, { from, to, sessions: found.slice(0, MAX_SESSIONS), truncated: found.length > MAX_SESSIONS });
};

module.exports = {
  saveFocusSession: oneAtATime(saveFocusSession), // it completes a slot, so it waits its turn (BUG-004)
  getSummary,
  getDaily,
  getWeekly,
  getMonthly,
  getTrends,
  getTimeManagement,
  getFocusInsights,
  getFocusSessions,
};