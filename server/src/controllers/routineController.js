// MapMyDay · server/src/controllers/routineController.js
// Routine templates, daily instances, item complete and skip.
// Steps 3.4, 3.5, 3.6, 5.6 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

const crypto = require('node:crypto');
const RoutineInstance = require('../models/RoutineInstance');
const RoutineTemplate = require('../models/RoutineTemplate');
const ScheduleTask = require('../models/ScheduleTask');
const AppError = require('../utils/AppError');
const { ensureDailyInstances, syncSlotFromItem } = require('../services/routineService');
const { toMinutes, minutesToTime, padTime } = require('../utils/time');
const { oneAtATime } = require('../utils/inTurn');

const NOT_FOUND = 'Routine not found';

// The rules in routineRoutes.js have already checked the shapes; this cleans the times
// and gives every item an id and an order. Throws 400 naming the item when times make no sense.
const normalizeItems = (items = []) =>
  items.map((item, i) => {
    const name = item.title?.trim() ? `"${String(item.title).trim().slice(0, 40)}"` : `item ${i + 1}`;
    let start = item.start_time ? padTime(item.start_time) : null;
    let end = item.end_time ? padTime(item.end_time) : null;
    if ((item.start_time && !start) || (item.end_time && !end)) {
      throw new AppError(400, `${name}: times must look like 06:30`);
    }
    if (end && !start) throw new AppError(400, `${name}: an end time needs a start time`);
    // A start plus a duration is enough: the end is calculated.
    if (start && !end && item.duration_minutes) {
      end = minutesToTime(Math.min(toMinutes(start) + item.duration_minutes, 23 * 60 + 59));
    }
    if (start && end && toMinutes(end) <= toMinutes(start)) {
      throw new AppError(400, `${name}: the end must be after the start`);
    }
    return {
      // The id stays with the item for life: the daily copies point back to it (Step 3.5).
      id: item.id || crypto.randomUUID(),
      title: item.title,
      notes: item.notes ?? '',
      // With both times the length is always worked out, so it can never disagree with them (UI-10).
      duration_minutes: start && end ? toMinutes(end) - toMinutes(start) : (item.duration_minutes ?? null),
      start_time: start,
      end_time: end,
      order: i,
    };
  });

const listTemplates = async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.active_only === 'true') filter.is_active = true;
  const routines = await RoutineTemplate.find(filter).sort({ name: 1 });
  res.json({ success: true, data: { routines } });
};

// The id AND the owner go in one query. Someone else's routine is simply "not found".
const findOwnTemplate = async (req) => {
  const routine = await RoutineTemplate.findOne({ _id: req.params.id, user: req.user.id });
  if (!routine) throw new AppError(404, NOT_FOUND);
  return routine;
};

const getTemplate = async (req, res) => {
  const routine = await findOwnTemplate(req);
  res.json({ success: true, data: { routine } });
};

// The list has no pages, and every active routine is copied into each day, so the number is
// limited where routines are MADE (Step 5.6, guide Part 7: "Lists have a maximum page size").
const MAX_ROUTINES = 50;

const createTemplate = async (req, res) => {
  const { name, description, color, icon, is_active, recurrence, items } = req.body;
  if ((await RoutineTemplate.countDocuments({ user: req.user.id })) >= MAX_ROUTINES) {
    throw new AppError(400, `You can have at most ${MAX_ROUTINES} routines`);
  }
  const routine = await RoutineTemplate.create({
    user: req.user.id, // the owner comes from the token, never from the body
    name,
    description,
    color,
    icon,
    is_active,
    recurrence,
    items: normalizeItems(items),
  });
  res.status(201).json({ success: true, data: { routine } });
};

// Allow-list: only these can change. user and _id can never come from the body.
const TEMPLATE_FIELDS = ['name', 'description', 'color', 'icon', 'is_active', 'recurrence'];

const updateTemplate = async (req, res) => {
  const body = req.body ?? {};
  const routine = await findOwnTemplate(req);

  const updates = Object.fromEntries(TEMPLATE_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  if (body.items !== undefined) updates.items = normalizeItems(body.items);
  if (Object.keys(updates).length === 0) throw new AppError(400, 'Nothing to update');

  routine.set(updates);
  await routine.save(); // save() runs all the schema rules, the custom-days one included
  res.json({ success: true, data: { routine } });
};

// Switch a routine on or off. With no body it flips; with { is_active } it sets.
const activateTemplate = async (req, res) => {
  const routine = await findOwnTemplate(req);
  routine.is_active = typeof req.body?.is_active === 'boolean' ? req.body.is_active : !routine.is_active;
  await routine.save();
  res.json({ success: true, data: { routine } });
};

const deleteTemplate = async (req, res) => {
  const routine = await RoutineTemplate.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!routine) throw new AppError(404, NOT_FOUND);
  // The routine's daily copies and the slots built from them go with it.
  await Promise.all([
    RoutineInstance.deleteMany({ user: req.user.id, template: routine._id }),
    ScheduleTask.deleteMany({ user: req.user.id, routine_template: routine._id }),
  ]);
  res.json({ success: true, message: 'Routine deleted' });
};

// ---------- Daily instances (Steps 3.5 and 3.6) ----------

// Opening a date creates that day's copy of each active routine that runs on that weekday,
// and puts their timed items into the day's schedule. Safe to call any number of times.
const getDaily = async (req, res) => {
  const instances = await ensureDailyInstances(req.user.id, req.params.date);
  res.json({ success: true, data: { date: req.params.date, instances } });
};

// The instance id AND the owner go in one query; then the item by its own id.
const findOwnInstanceItem = async (req) => {
  const instance = await RoutineInstance.findOne({ _id: req.params.id, user: req.user.id });
  if (!instance) throw new AppError(404, 'Routine day not found');
  const item = instance.items.find((it) => it.id === req.params.itemId);
  if (!item) throw new AppError(404, 'Item not found');
  return { instance, item };
};

// Edit one item of one day (its notes or title). The template is not touched.
const ITEM_EDIT_FIELDS = ['title', 'notes'];

const updateInstanceItem = async (req, res) => {
  const body = req.body ?? {};
  const { instance, item } = await findOwnInstanceItem(req);
  const updates = Object.fromEntries(ITEM_EDIT_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  if (Object.keys(updates).length === 0) throw new AppError(400, 'Nothing to update');
  item.set(updates);
  await instance.save();
  res.json({ success: true, data: { instance } });
};

// Set an item 'completed' or 'skipped' (or back to 'pending' to reopen it),
// then tell its slot in the schedule, so the two always agree.
const completeInstanceItem = async (req, res) => {
  const { instance, item } = await findOwnInstanceItem(req);
  item.status = req.body.status;
  item.completed_at = item.status === 'completed' ? new Date() : null;
  await instance.save();
  await syncSlotFromItem(req.user.id, item);
  res.json({ success: true, data: { instance } });
};

module.exports = {
  listTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  activateTemplate,
  // These read or change slots or a day's routine copy, so they wait their turn (BUG-004).
  deleteTemplate: oneAtATime(deleteTemplate),
  getDaily: oneAtATime(getDaily),
  updateInstanceItem: oneAtATime(updateInstanceItem),
  completeInstanceItem: oneAtATime(completeInstanceItem),
};
