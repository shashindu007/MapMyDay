// MapMyDay · server/src/services/statsService.js
// Aggregation pipelines that calculate statistics when asked.
// Steps 4.3, 4.4 · Week 4 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const ScheduleTask = require('../models/ScheduleTask');
const Task = require('../models/Task');
const { isRealDate } = require('../utils/dates');

// WHY "ON DEMAND": the old project kept a separate table of daily numbers and changed it on every
// task change. Each forgotten update left a wrong number behind. Here nothing is stored: the
// numbers are calculated from the tasks and slots themselves, every time someone asks.
// So they can never disagree with the real data.
//
// An aggregation pipeline is a list of stages. Documents go in at the top; each stage changes
// them and passes them on: filter ($match) -> reshape ($project) -> add the other collection
// ($unionWith) -> group by day ($group) -> sort ($sort).

// The text id from the token must become a real ObjectId. find() converts it for us; aggregate()
// does NOT. With the plain text, $match finds nothing and gives NO error: every day looks empty.
const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

// '09:30' -> 570, inside the database. Times are always two-digit 'HH:MM' (the schemas check it).
const minutesOf = (field) => ({
  $add: [
    { $multiply: [{ $toInt: { $substrBytes: [field, 0, 2] } }, 60] },
    { $toInt: { $substrBytes: [field, 3, 2] } },
  ],
});

const isCompleted = { $eq: ['$status', 'completed'] };

// Both collections are turned into the SAME small shape, so one $group can count them together:
//   { date, status, planned, actual }
// planned: minutes planned for it. actual: minutes really spent, if anyone recorded them.
const slotShape = {
  $project: {
    _id: 0,
    date: '$scheduled_date',
    status: 1,
    // A slot IS its time window, so the plan is end minus start (not duration_minutes, which a
    // routine item can set to something else).
    planned: { $subtract: [minutesOf('$slot_end_time'), minutesOf('$slot_start_time')] },
    actual: '$actual_duration_minutes',
  },
};

const taskShape = {
  $project: {
    _id: 0,
    date: '$scheduled_date',
    status: 1,
    planned: { $ifNull: ['$duration_minutes', 0] }, // a task with no duration plans 0 minutes
    actual: '$actual_duration_minutes',
  },
};

// One row per day that has anything, oldest first:
//   { date, total, completed, scheduled_minutes, spent_minutes }
//
//   total             every slot and dated task of the day, whatever its status. The same count as
//                     the Week page, so the two always show the same numbers.
//   completed         those with status 'completed'.
//   scheduled_minutes the minutes planned for them.
//   spent_minutes     the minutes really spent: the recorded time (focus sessions, edits). A
//                     completed item with no recorded time counts its planned minutes; an item
//                     that is not done and has no recorded time counts 0.
//
// from and to are the user's own days, 'YYYY-MM-DD', both included. Days with nothing are NOT
// in the list; Step 4.4 fills them with zeros for the charts.
const dailyStats = async (userId, from, to) => {
  if (!isRealDate(from) || !isRealDate(to)) throw new Error(`dailyStats needs real dates, got ${from} and ${to}`);
  if (from > to) return [];

  // $match FIRST, and always with the user: it uses the index, and only this user's
  // documents ever reach the later stages. Without the user, it would count everyone's tasks.
  const match = { $match: { user: toObjectId(userId), scheduled_date: { $gte: from, $lte: to } } };

  return ScheduleTask.aggregate([
    match,
    slotShape,
    // Add the tasks to the same stream, as if they were one collection. ("Join tasks and slots.")
    { $unionWith: { coll: Task.collection.name, pipeline: [match, taskShape] } },
    {
      $group: {
        _id: '$date', // one group per day
        total: { $sum: 1 },
        completed: { $sum: { $cond: [isCompleted, 1, 0] } },
        scheduled_minutes: { $sum: '$planned' },
        spent_minutes: { $sum: { $ifNull: ['$actual', { $cond: [isCompleted, '$planned', 0] }] } },
      },
    },
    { $sort: { _id: 1 } }, // 'YYYY-MM-DD' text sorts in date order
    { $project: { _id: 0, date: '$_id', total: 1, completed: 1, scheduled_minutes: 1, spent_minutes: 1 } },
  ]);
};

// A day with nothing in it.
const emptyDay = (date) => ({ date, total: 0, completed: 0, scheduled_minutes: 0, spent_minutes: 0 });

// The summary for one day. Always a row, even for an empty day.
const dayStats = async (userId, date) => (await dailyStats(userId, date, date))[0] ?? emptyDay(date);

module.exports = { dailyStats, dayStats, emptyDay, toObjectId };
