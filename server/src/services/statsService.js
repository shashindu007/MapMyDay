// MapMyDay · server/src/services/statsService.js
// Aggregation pipelines that calculate statistics when asked.
// Steps 4.3, 4.4, UI-12 · Week 4 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const ScheduleTask = require('../models/ScheduleTask');
const Task = require('../models/Task');
const FocusSession = require('../models/FocusSession');
const RoutineInstance = require('../models/RoutineInstance');
const { isCalendarDay, addDays, daysBetween } = require('../utils/dates');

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
//   { date, status, planned, actual, category, completed_at }
// planned: minutes planned for it. actual: minutes really spent, if anyone recorded them.
const commonFields = {
  _id: 0,
  date: '$scheduled_date',
  status: 1,
  actual: '$actual_duration_minutes',
  category: 1,
  completed_at: 1,
};

const slotShape = {
  $project: {
    ...commonFields,
    // A slot IS its time window, so the plan is end minus start (not duration_minutes, which a
    // routine item can set to something else).
    planned: { $subtract: [minutesOf('$slot_end_time'), minutesOf('$slot_start_time')] },
  },
};

const taskShape = {
  $project: {
    ...commonFields,
    planned: { $ifNull: ['$duration_minutes', 0] }, // a task with no duration plans 0 minutes
  },
};

// Minutes really spent on one item: the recorded time; else the plan if it is done; else 0.
const spentOf = { $ifNull: ['$actual', { $cond: [isCompleted, '$planned', 0] }] };

// The counts every report shows, as $group fields.
const countFields = {
  total: { $sum: 1 },
  completed: { $sum: { $cond: [isCompleted, 1, 0] } },
  scheduled_minutes: { $sum: '$planned' },
  spent_minutes: { $sum: spentOf },
};

// The first stages of every slot + task report: this user's items, in the common shape.
// $match FIRST, and always with the user: it uses the index, and only this user's
// documents ever reach the later stages. Without the user, it would count everyone's tasks.
const itemsOf = (userId, dateFilter) => {
  const match = { $match: { user: toObjectId(userId), ...(dateFilter && { scheduled_date: dateFilter }) } };
  return [
    match,
    slotShape,
    // Add the tasks to the same stream, as if they were one collection. ("Join tasks and slots.")
    { $unionWith: { coll: Task.collection.name, pipeline: [match, taskShape] } },
  ];
};

// A check on our own code, not on the user's input (the routes do that, with isRealDate). Any
// 4-digit year: the week of 2100-12-31, a day users may ask for, ends in 2101.
const checkRange = (name, from, to) => {
  if (!isCalendarDay(from) || !isCalendarDay(to)) throw new Error(`${name} needs real dates, got ${from} and ${to}`);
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
// in the list; fillDays() below fills them with zeros for the charts.
const dailyStats = async (userId, from, to) => {
  checkRange('dailyStats', from, to);
  if (from > to) return [];
  return ScheduleTask.aggregate([
    ...itemsOf(userId, { $gte: from, $lte: to }),
    { $group: { _id: '$date', ...countFields } }, // one group per day
    { $sort: { _id: 1 } }, // 'YYYY-MM-DD' text sorts in date order
    { $project: { _id: 0, date: '$_id', total: 1, completed: 1, scheduled_minutes: 1, spent_minutes: 1 } },
  ]);
};

// A day with nothing in it.
const emptyDay = (date) => ({ date, total: 0, completed: 0, scheduled_minutes: 0, spent_minutes: 0 });

// The summary for one day. Always a row, even for an empty day.
const dayStats = async (userId, date) => (await dailyStats(userId, date, date))[0] ?? emptyDay(date);

// ---------------------------------------------------------------------------------------------
// Step 4.4: the same idea for focus sessions, and the helpers the analytics routes share.
// ---------------------------------------------------------------------------------------------

// percent(3, 4) -> 75. A whole number. 0 when there is nothing to divide by, so a chart line
// drops to 0 on an empty day instead of breaking.
const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

// Charts need one row for EVERY day, or the line jumps over the empty ones and lies.
// fillDays(rows, from, to, makeEmpty) keeps the rows that exist and makes a zero row for the rest.
// BUG-001: it COUNTS the days first, then makes exactly that many rows. The old loop compared the
// dates as text and never ended after 9999-12-31, which froze the server for everyone.
// MAX_FILL_DAYS is a second guard: no chart asks for more than a year (366 in a leap year).
const MAX_FILL_DAYS = 366;
const fillDays = (rows, from, to, makeEmpty) => {
  checkRange('fillDays', from, to);
  const count = daysBetween(from, to) + 1;
  if (count > MAX_FILL_DAYS) throw new RangeError(`fillDays allows at most ${MAX_FILL_DAYS} days, got ${count}`);
  const byDate = new Map(rows.map((row) => [row.date, row]));
  return Array.from({ length: Math.max(count, 0) }, (_, i) => {
    const date = addDays(from, i);
    return byDate.get(date) ?? makeEmpty(date);
  });
};

// The last `days` days, ending today: lastDays('2026-11-18', 7) -> { from: '2026-11-12', to: '2026-11-18' }.
const lastDays = (today, days) => ({ from: addDays(today, -(days - 1)), to: today });

const focusCounts = {
  sessions: { $sum: 1 },
  minutes: { $sum: '$actual_minutes' }, // focused time, pauses not included
  completed: { $sum: { $cond: [isCompleted, 1, 0] } }, // ran for the whole target
};

const emptyFocusDay = (date) => ({ date, sessions: 0, minutes: 0, completed: 0 });

// "No category" reads better on a chart than an empty label.
const NO_CATEGORY = 'Uncategorised';
const categoryName = { $cond: [{ $eq: [{ $ifNull: ['$category', ''] }, ''] }, NO_CATEGORY, '$category'] };

// Focus sessions between two days, in one trip to the database. $facet runs several small
// pipelines on the same documents:
//   days         sparse rows { date, sessions, minutes, completed }, oldest first
//   by_category  [{ category, sessions, minutes }], most minutes first
const focusStats = async (userId, from, to) => {
  checkRange('focusStats', from, to);
  if (from > to) return { days: [], by_category: [] };
  const [result] = await FocusSession.aggregate([
    { $match: { user: toObjectId(userId), date: { $gte: from, $lte: to } } }, // uses the { user, date } index
    {
      $facet: {
        days: [
          { $group: { _id: '$date', ...focusCounts } },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, date: '$_id', sessions: 1, minutes: 1, completed: 1 } },
        ],
        by_category: [
          { $group: { _id: categoryName, sessions: { $sum: 1 }, minutes: { $sum: '$actual_minutes' } } },
          { $sort: { minutes: -1, _id: 1 } },
          { $project: { _id: 0, category: '$_id', sessions: 1, minutes: 1 } },
        ],
      },
    },
  ]);
  return result;
};

// UI-12: routine items that have no slot (no time, or their time was taken), one row per day:
//   { date, routine_total, routine_completed }
// The Today page shows them, but they are in neither collection above. They get fields of their own,
// so total and completed stay the same numbers as on the Week page.
// The same rule as routineItemsWithoutSlot in the browser: an item whose slot the user deleted
// (slot_placed) is hidden there, so it does not count here.
const routineStats = async (userId, from, to) => {
  checkRange('routineStats', from, to);
  if (from > to) return [];
  return RoutineInstance.aggregate([
    { $match: { user: toObjectId(userId), date: { $gte: from, $lte: to } } },
    { $unwind: '$items' }, // one document for each item
    { $match: { 'items.scheduled_task': null, 'items.slot_placed': { $ne: true } } },
    {
      $group: {
        _id: '$date',
        routine_total: { $sum: 1 },
        routine_completed: { $sum: { $cond: [{ $eq: ['$items.status', 'completed'] }, 1, 0] } },
      },
    },
    { $project: { _id: 0, date: '$_id', routine_total: 1, routine_completed: 1 } },
  ]);
};

const emptyRoutineDay = (date) => ({ date, routine_total: 0, routine_completed: 0 });

// Adds up a list of day rows. Every field except `date` is a number.
const sumRows = (rows, fields) =>
  Object.fromEntries(fields.map((field) => [field, rows.reduce((sum, row) => sum + row[field], 0)]));

// The report for any range of days: weekly, monthly, trends and one day all use it.
//   days    one row per day, NO gaps:
//           { date, total, completed, completion_rate, scheduled_minutes, spent_minutes,
//             focus_sessions, focus_minutes, routine_total, routine_completed }
//   totals  the same numbers for the whole range, plus the focus success rate
const rangeReport = async (userId, from, to) => {
  const [items, focus, routines] = await Promise.all([
    dailyStats(userId, from, to),
    focusStats(userId, from, to),
    routineStats(userId, from, to),
  ]);
  const focusDays = fillDays(focus.days, from, to, emptyFocusDay);
  const routineDays = fillDays(routines, from, to, emptyRoutineDay);

  const days = fillDays(items, from, to, emptyDay).map((day, i) => ({
    ...day,
    completion_rate: percent(day.completed, day.total),
    focus_sessions: focusDays[i].sessions,
    focus_minutes: focusDays[i].minutes,
    routine_total: routineDays[i].routine_total,
    routine_completed: routineDays[i].routine_completed,
  }));

  const itemSums = sumRows(days, ['total', 'completed', 'scheduled_minutes', 'spent_minutes']);
  const focusSums = sumRows(focusDays, ['sessions', 'minutes', 'completed']);
  return {
    from,
    to,
    totals: {
      ...itemSums,
      completion_rate: percent(itemSums.completed, itemSums.total),
      focus_sessions: focusSums.sessions,
      focus_minutes: focusSums.minutes,
      focus_success_rate: percent(focusSums.completed, focusSums.sessions), // sessions run to the end
    },
    days,
  };
};

// All-time totals. Here undated tasks count too: "everything you ever planned".
const summary = async (userId) => {
  const user = toObjectId(userId);
  const [[items], [focus]] = await Promise.all([
    ScheduleTask.aggregate([...itemsOf(userId), { $group: { _id: null, ...countFields } }]),
    FocusSession.aggregate([{ $match: { user } }, { $group: { _id: null, ...focusCounts } }]),
  ]);
  const i = items ?? { total: 0, completed: 0, scheduled_minutes: 0, spent_minutes: 0 };
  const f = focus ?? { sessions: 0, minutes: 0, completed: 0 };
  return {
    total: i.total,
    completed: i.completed,
    completion_rate: percent(i.completed, i.total),
    scheduled_minutes: i.scheduled_minutes,
    spent_minutes: i.spent_minutes,
    focus_sessions: f.sessions,
    focus_minutes: f.minutes,
    focus_success_rate: percent(f.completed, f.sessions),
  };
};

// "When do I finish my work, and do my plans match reality?"
//   by_hour      24 rows { hour: 0..23, completed }: items finished in that hour of the
//                user's own clock (completed_at is a real moment in time, stored in UTC)
//   by_category  [{ category, items, planned_minutes, actual_minutes }], most planned first
const timeManagement = async (userId, from, to, timeZone) => {
  checkRange('timeManagement', from, to);
  if (from > to) return { by_hour: [], by_category: [] };
  const [result] = await ScheduleTask.aggregate([
    ...itemsOf(userId, { $gte: from, $lte: to }),
    {
      $facet: {
        by_hour: [
          { $match: { status: 'completed', completed_at: { $type: 'date' } } },
          // $hour with a timezone: 03:30 UTC is 09:00 in Colombo, and that is the hour the user lived.
          { $group: { _id: { $hour: { date: '$completed_at', timezone: timeZone } }, completed: { $sum: 1 } } },
        ],
        by_category: [
          {
            $group: {
              _id: categoryName,
              items: { $sum: 1 },
              planned_minutes: { $sum: '$planned' },
              actual_minutes: { $sum: spentOf },
            },
          },
          { $sort: { planned_minutes: -1, _id: 1 } },
          { $project: { _id: 0, category: '$_id', items: 1, planned_minutes: 1, actual_minutes: 1 } },
        ],
      },
    },
  ]);
  // All 24 hours, so the bar chart has no holes.
  const done = new Map(result.by_hour.map((row) => [row._id, row.completed]));
  const by_hour = Array.from({ length: 24 }, (_, hour) => ({ hour, completed: done.get(hour) ?? 0 }));
  return { by_hour, by_category: result.by_category };
};

// 95 -> '1 h 35 min'. For the insight sentences.
const formatMinutes = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
};

// '2026-11-16' -> 'Mon 16 Nov'. UTC, because the text is already the user's own day.
const formatDay = (date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(`${date}T00:00:00Z`));

// Short sentences for the Focus Metrics page. A pure function: numbers in, text out.
const focusSentences = ({ totals, best_day, by_category, today_minutes, average_minutes, days }) => {
  if (totals.sessions === 0) return [`No focus sessions in the last ${days} days yet. Start one from Today.`];
  const lines = [`You focused for ${formatMinutes(totals.minutes)} in ${totals.sessions} sessions over the last ${days} days.`];
  if (best_day) lines.push(`Your best day was ${formatDay(best_day.date)}, with ${formatMinutes(best_day.minutes)}.`);
  const top = by_category[0];
  if (top) lines.push(`Most of your focus went to ${top.category} (${percent(top.minutes, totals.minutes)}%).`);
  lines.push(`You finished ${totals.completed} of ${totals.sessions} sessions at full length (${totals.success_rate}%).`);
  if (today_minutes === 0) lines.push('No focus yet today.');
  else if (today_minutes > average_minutes) lines.push(`Today is above your average of ${formatMinutes(average_minutes)} a day.`);
  return lines;
};

// Everything the Focus Metrics page shows, for the last `days` days ending today.
//   daily        one row per day, no gaps: { date, sessions, minutes, completed }
//   weekly       one row per week (Sunday start) that the range touches: { week_start, sessions, minutes }
//   by_category  [{ category, sessions, minutes }]
//   totals, today_minutes, average_minutes (per day, empty days included), best_day, insights
const focusInsights = async (userId, today, days) => {
  const { from, to } = lastDays(today, days);
  const focus = await focusStats(userId, from, to);
  const daily = fillDays(focus.days, from, to, emptyFocusDay);

  const weeks = new Map();
  for (const day of daily) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay(); // 0 is Sunday
    const week_start = addDays(day.date, -weekday);
    const week = weeks.get(week_start) ?? { week_start, sessions: 0, minutes: 0 };
    week.sessions += day.sessions;
    week.minutes += day.minutes;
    weeks.set(week_start, week);
  }

  const sums = sumRows(daily, ['sessions', 'minutes', 'completed']);
  const totals = { ...sums, success_rate: percent(sums.completed, sums.sessions) };
  // The day with the most minutes; the earliest one wins a tie. None when nothing was saved.
  const best = daily.reduce((top, day) => (day.minutes > (top?.minutes ?? 0) ? day : top), null);
  const best_day = best && { date: best.date, minutes: best.minutes };
  const today_minutes = daily[daily.length - 1].minutes;
  const average_minutes = Math.round(sums.minutes / days);

  const report = { from, to, totals, today_minutes, average_minutes, best_day, daily, weekly: [...weeks.values()], by_category: focus.by_category };
  return { ...report, insights: focusSentences({ ...report, days }) };
};

module.exports = {
  dailyStats,
  dayStats,
  emptyDay,
  toObjectId,
  percent,
  fillDays,
  lastDays,
  focusStats,
  rangeReport,
  summary,
  timeManagement,
  focusInsights,
  formatMinutes,
};
