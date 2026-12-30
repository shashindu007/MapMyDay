// MapMyDay · client/src/utils/dayItems.js
// What is on a day, for Today, Week and Calendar: joinDay, dayOf, bucketDayItems, summarizeDay and more. Pure functions.
// Step 3.7, UI-07 · Week 3 · docs/FILE-STRUCTURE.md

// Pure functions: no React, no network, no clock of their own. The caller hands in the items
// and "now", and the same input always gives the same answer. That makes them easy to test.

export const toMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export const minutesToTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

// A task with a time but no duration still needs an end for the buckets to work with.
const DEFAULT_TASK_MINUTES = 30;

// The Today page shows three kinds of records. This turns each into ONE common shape,
// so the bucket logic below never has to ask "is this a slot or a task?".
//   normalizeDayItem('slot', slot)          - a schedule slot (times always set)
//   normalizeDayItem('task', task)          - a free task from the Tasks page
//   normalizeDayItem('routine-item', item, instance) - a routine item that has NO slot
export const normalizeDayItem = (kind, record, instance) => {
  const base = {
    key: `${kind}-${instance ? `${instance.id}-${record.id}` : record.id}`,
    kind,
    id: record.id,
    title: record.title,
    status: record.status,
    completedAt: record.completed_at ?? null,
    priority: record.priority ?? 'medium',
    category: record.category ?? '',
    startMinutes: null,
    endMinutes: null,
  };

  if (kind === 'slot') {
    return {
      ...base,
      startMinutes: toMin(record.slot_start_time),
      endMinutes: toMin(record.slot_end_time),
      fromRoutine: record.source === 'routine',
    };
  }
  if (kind === 'task') {
    const start = record.scheduled_time ? toMin(record.scheduled_time) : null;
    return {
      ...base,
      startMinutes: start,
      endMinutes: start === null ? null : start + (record.duration_minutes ?? DEFAULT_TASK_MINUTES),
    };
  }
  // 'routine-item': an item whose routine did not give it a slot (no times, or its time was taken).
  return {
    ...base,
    instanceId: instance.id,
    category: instance.name,
    fromRoutine: true,
    startMinutes: record.start_time ? toMin(record.start_time) : null,
    endMinutes: record.end_time ? toMin(record.end_time) : null,
  };
};

// The routine items the Today page must list itself: those that never got a slot (no times, or
// their time was taken). An item WITH a slot is already shown as that slot. An item that HAD one
// (slot_placed) and has none now was deleted from the day by the user: it stays hidden (BUG-003).
export const routineItemsWithoutSlot = (instances) =>
  instances.flatMap((instance) =>
    instance.items
      .filter((item) => !item.scheduled_task && !item.slot_placed)
      .map((item) => normalizeDayItem('routine-item', item, instance)),
  );

// ---------- One day, counted the same way on every page (UI-07) ----------

// Everything of one day in ONE shape and one list: its slots, its free tasks, and the routine items
// that have no slot. The lists may hold other days too: a task added for another day, or a whole month.
export const joinDay = ({ date, slots = [], tasks = [], instances = [] }) => [
  ...slots.map((slot) => normalizeDayItem('slot', slot)),
  ...tasks.filter((task) => task.scheduled_date === date).map((task) => normalizeDayItem('task', task)),
  ...routineItemsWithoutSlot(instances),
];

// Does this routine run on this date? The same rule the server uses (routineService.js).
export const runsOn = (recurrence, date) => {
  if (recurrence.start_date && date < recurrence.start_date) return false;
  if (recurrence.end_date && date > recurrence.end_date) return false;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (recurrence.type === 'daily') return true;
  if (recurrence.type === 'weekdays') return weekday >= 1 && weekday <= 5;
  if (recurrence.type === 'weekends') return weekday === 0 || weekday === 6;
  return recurrence.days_of_week.includes(weekday);
};

// One day for Week and Calendar: { date, items, steps: { total, done }, planned, total, done }
//   items     what can be listed, in time order
//   steps     a day that is over: its routine steps without a time. Only their number is known (from
//             row, the day in GET /api/analytics/weekly or monthly). Asking for the steps themselves
//             would make them, and turn a rest day into a day with a plan.
//   planned   a day to come: the routines that will run on it. Their steps are made when the day comes.
//   total, done  the numbers of the day, with all of these. For today the same as on the Today page.
export const dayOf = ({ date, today, slots, tasks, instances, routines = [], row }) => {
  const items = joinDay({ date, slots, tasks, instances: date === today ? instances : [] }).sort(byStart);
  const isOver = date < today;
  const steps = { total: (isOver && row?.routine_total) || 0, done: (isOver && row?.routine_completed) || 0 };
  const planned = date > today ? routines.filter((routine) => routine.is_active && runsOn(routine.recurrence, date)) : [];
  return {
    date,
    items,
    steps,
    planned,
    total: items.length + steps.total + planned.reduce((sum, routine) => sum + routine.items.length, 0),
    done: items.filter((item) => item.status === 'completed').length + steps.done,
  };
};

// How full a day is, as 0 to 3 dots in the Calendar: 1 to 2 things, 3 to 5, 6 or more.
export const dotsFor = (total) => (total === 0 ? 0 : 1 + Number(total > 2) + Number(total > 5));

// One editor row as the server wants it. The editor cannot change the status or the focused minutes,
// so for a slot that exists already it does not send them: a focus session may have completed the
// slot while the editor was open, and the old values would undo that (BUG-007).
export const slotForSave = ({ key: _key, ...slot }) => {
  if (!slot.id) return slot;
  const { status: _status, actual_duration_minutes: _minutes, ...rest } = slot;
  return rest;
};

// 'skipped' is the routine word, 'missed' and 'cancelled' are the slot words for "did not happen".
const isMissed = (item) => item.status === 'missed' || item.status === 'cancelled' || item.status === 'skipped';

const byStart = (a, b) => (a.startMinutes ?? 24 * 60) - (b.startMinutes ?? 24 * 60) || a.title.localeCompare(b.title);

// Sorts every item into exactly one bucket. The chain checks in order and the FIRST match
// wins, so an item can never be in two places (the guide's pattern).
export const bucketDayItems = (items, nowMinutes) => {
  const buckets = { completed: [], incomplete: [], anytime: [], needsReview: [], current: [], upcoming: [] };

  for (const item of items) {
    if (item.status === 'completed') buckets.completed.push(item);
    else if (isMissed(item)) buckets.incomplete.push(item);
    else if (item.startMinutes === null) buckets.anytime.push(item);
    else if (item.endMinutes <= nowMinutes) buckets.needsReview.push(item); // its time has passed, unanswered
    else if (item.startMinutes <= nowMinutes) buckets.current.push(item); // happening right now
    else buckets.upcoming.push(item); // later today
  }

  for (const list of Object.values(buckets)) list.sort(byStart);
  return buckets;
};

// What is still open today, the next one first: now, later, any time, and at the end what is over
// and not answered yet. So a short list never starts with something that is over.
export const openItems = (items, nowMinutes) => {
  const { current, upcoming, anytime, needsReview } = bucketDayItems(items, nowMinutes);
  return [...current, ...upcoming, ...anytime, ...needsReview];
};

// The one line at the top: "3 of 8 done", the bar, and "Next at 14:00".
export const summarizeDay = (items, nowMinutes) => {
  const total = items.length;
  const done = items.filter((item) => item.status === 'completed').length;
  const nextStarts = items
    .filter((item) => !isMissed(item) && item.status !== 'completed' && item.startMinutes !== null && item.startMinutes > nowMinutes)
    .map((item) => item.startMinutes);
  return {
    total,
    done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    nextAt: nextStarts.length === 0 ? null : minutesToTime(Math.min(...nextStarts)),
  };
};
