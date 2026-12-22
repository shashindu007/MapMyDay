// MapMyDay · server/src/services/routineService.js
// matchesRecurrence, ensureDailyInstances (upsert), and keeping routine items and slots in step.
// Steps 3.5, 3.6, 5.6 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

const RoutineInstance = require('../models/RoutineInstance');
const RoutineTemplate = require('../models/RoutineTemplate');
const ScheduleTask = require('../models/ScheduleTask');
const { overlaps } = require('./scheduleService');
const { slotStatusForItem, itemStatusForSlot } = require('../utils/status');

const isDuplicateKey = (err) => err.code === 11000;

// Does this routine run on this date? 0 is Sunday, 6 is Saturday.
const matchesRecurrence = (recurrence, date) => {
  if (recurrence.start_date && date < recurrence.start_date) return false;
  if (recurrence.end_date && date > recurrence.end_date) return false;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  switch (recurrence.type) {
    case 'daily':
      return true;
    case 'weekdays':
      return weekday >= 1 && weekday <= 5;
    case 'weekends':
      return weekday === 0 || weekday === 6;
    case 'custom':
      return recurrence.days_of_week.includes(weekday);
    default:
      return false;
  }
};

// A fresh copy of each template item, ready to be acted on today.
const buildItems = (template) =>
  template.items.map((item) => ({
    id: item.id,
    title: item.title,
    notes: item.notes,
    duration_minutes: item.duration_minutes,
    start_time: item.start_time,
    end_time: item.end_time,
    order: item.order,
    status: 'pending',
    scheduled_task: null,
    slot_placed: false,
    completed_at: null,
  }));

// Step 3.6: an instance item WITH times becomes a slot in the day's schedule, unless a slot
// is already there. The slot remembers the item (routine_item_id) and the item remembers
// the slot (scheduled_task), so each side can tell the other about a status change.
// Each item gets a slot at most ONCE per day: a slot the user deleted stays deleted (BUG-003).
const placeItemsInSchedule = async (userId, date, instances) => {
  // One read of the day; kept up to date in memory as slots are added.
  const daySlots = await ScheduleTask.find({ user: userId, scheduled_date: date });

  for (const instance of instances) {
    let changed = false;
    for (const item of instance.items) {
      if (!item.start_time || !item.end_time) continue;

      // 1. Is its slot in the day? The link is enough when the id still exists. Otherwise look for
      // the slot that remembers this item: a day saved before BUG-007 was fixed gave its slots new
      // ids, and an earlier request may have crashed between creating the slot and linking it.
      let slot =
        daySlots.find((s) => String(s._id) === String(item.scheduled_task)) ??
        daySlots.find((s) => s.routine_item_id === item.id && String(s.routine_instance) === String(instance._id));

      // 2. No slot, but it had one: the user deleted it (or cleared the day). Leave it deleted.
      // Days saved before slot_placed existed have only the old link, which says the same.
      if (!slot && (item.slot_placed || item.scheduled_task)) {
        if (item.scheduled_task || !item.slot_placed) {
          item.scheduled_task = null;
          item.slot_placed = true;
          changed = true;
        }
        continue;
      }

      // 3. It never had a slot: place it now, if its time is free.
      if (!slot) {
        const mine = { start: item.start_time, end: item.end_time };
        // The schedule wins: an item that would overlap an existing slot is simply not placed.
        const blocked = daySlots.some((s) => overlaps(mine, { start: s.slot_start_time, end: s.slot_end_time }));
        if (blocked) continue;

        try {
          slot = await ScheduleTask.create({
            user: userId,
            scheduled_date: date,
            slot_start_time: item.start_time,
            slot_end_time: item.end_time,
            title: item.title,
            category: instance.name, // the routine's name, so the day shows where the slot came from
            duration_minutes: item.duration_minutes,
            status: slotStatusForItem(item.status),
            source: 'routine',
            routine_template: instance.template,
            routine_instance: instance._id,
            routine_item_id: item.id,
          });
          daySlots.push(slot);
        } catch (err) {
          // Two requests at the same moment: the unique index let only one create this slot.
          if (!isDuplicateKey(err)) throw err;
          slot = await ScheduleTask.findOne({ user: userId, scheduled_date: date, slot_start_time: item.start_time });
          if (!slot) continue;
        }
      }
      if (String(item.scheduled_task) !== String(slot._id) || !item.slot_placed) {
        item.scheduled_task = slot._id;
        item.slot_placed = true;
        changed = true;
      }
    }
    if (changed) await instance.save();
  }
};

// Step 3.5: opening a date creates that day's copy of each active routine that runs on
// that weekday. Safe to call any number of times, from any number of requests at once.
const ensureDailyInstances = async (userId, date) => {
  const templates = await RoutineTemplate.find({ user: userId, is_active: true });

  for (const template of templates.filter((t) => matchesRecurrence(t.recurrence, date))) {
    try {
      // Upsert: "insert if missing". $setOnInsert writes these fields ONLY when the document
      // is new, so a copy that already exists (maybe half completed) is never overwritten.
      await RoutineInstance.updateOne(
        { user: userId, template: template._id, date },
        {
          $setOnInsert: {
            name: template.name,
            color: template.color,
            icon: template.icon,
            items: buildItems(template),
          },
        },
        // runValidators: the schema rules also apply to updates, not only to create().
        { upsert: true, runValidators: true },
      );
    } catch (err) {
      // Two upserts at the same moment can still clash; the other request won, which is fine.
      if (!isDuplicateKey(err)) throw err;
    }
  }

  const instances = await RoutineInstance.find({ user: userId, date }).sort({ name: 1 });
  await placeItemsInSchedule(userId, date, instances);
  return instances;
};

// Step 3.6, slot -> item: a slot's status changed; tell its routine item.
// The user is part of the query (the old project updated items by id alone — never again).
const syncItemFromSlot = async (slot) => {
  if (!slot.routine_instance || !slot.routine_item_id) return;
  await RoutineInstance.updateOne(
    { _id: slot.routine_instance, user: slot.user, 'items.id': slot.routine_item_id },
    {
      $set: {
        'items.$.status': itemStatusForSlot(slot.status),
        'items.$.completed_at': slot.status === 'completed' ? slot.completed_at : null,
      },
    },
    { runValidators: true },
  );
};

// Step 3.6, item -> slot: an item's status changed; tell its slot.
const syncSlotFromItem = async (userId, item) => {
  if (!item.scheduled_task) return;
  const status = slotStatusForItem(item.status);
  await ScheduleTask.updateOne(
    { _id: item.scheduled_task, user: userId },
    { $set: { status, completed_at: status === 'completed' ? item.completed_at : null } },
    { runValidators: true },
  );
};

module.exports = { matchesRecurrence, buildItems, ensureDailyInstances, syncItemFromSlot, syncSlotFromItem };
