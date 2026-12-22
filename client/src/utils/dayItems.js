// MapMyDay · client/src/utils/dayItems.js
// normalizeDayItem, routineItemsWithoutSlot, slotForSave, bucketDayItems, summarizeDay. Pure functions.
// Step 3.7 · Week 3 · docs/FILE-STRUCTURE.md

// Pure functions: no React, no network, no clock of their own. The caller hands in the items
// and "now", and the same input always gives the same answer. That makes them easy to test.

const toMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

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
