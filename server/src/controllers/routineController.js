// MapMyDay · server/src/controllers/routineController.js
// Routine templates, daily instances, item complete and skip.
// Steps 3.4, 3.5, 3.6 · Week 3 · docs/FILE-STRUCTURE.md

const crypto = require('crypto');
const RoutineTemplate = require('../models/RoutineTemplate');
const AppError = require('../utils/AppError');
const { toMinutes, minutesToTime, padTime } = require('../utils/time');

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
      duration_minutes: item.duration_minutes ?? (start && end ? toMinutes(end) - toMinutes(start) : null),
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

const createTemplate = async (req, res) => {
  const { name, description, color, icon, is_active, recurrence, items } = req.body;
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
  // Step 3.5 adds: also delete this routine's daily copies and their slots.
  res.json({ success: true, message: 'Routine deleted' });
};

module.exports = { listTemplates, getTemplate, createTemplate, updateTemplate, activateTemplate, deleteTemplate };
