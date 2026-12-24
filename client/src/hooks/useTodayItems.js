// MapMyDay · client/src/hooks/useTodayItems.js
// Joins slots, tasks and routine items for today into one list.
// Step 3.7, BUG-008 · Week 3 · docs/FILE-STRUCTURE.md

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRoutines } from '../context/RoutineContext';
import { useSchedule } from '../context/ScheduleContext';
import { useTasks } from '../context/TaskContext';
import { todayIn, wallTime } from '../utils/dates';
import { bucketDayItems, normalizeDayItem, routineItemsWithoutSlot, summarizeDay } from '../utils/dayItems';

const TICK_MS = 30 * 1000;

export const readNowMinutes = (timeZone) => {
  const time = wallTime(timeZone).slice(11); // 'HH:MM'
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
};

// Everything the Today page needs: the three caches joined into one list, sorted into
// buckets against a clock that ticks every 30 seconds. When a slot's end time passes,
// the next tick moves it from "Happening Now" to "Needs Review" by itself; no refresh.
export default function useTodayItems() {
  const { user } = useAuth();
  const today = todayIn(user.timezone);
  const { scheduleByDate, fetchDay, updateSlotStatus } = useSchedule();
  const { instancesByDate, fetchDaily, setItemStatus } = useRoutines();
  const { todayTasks, fetchToday, updateTaskStatus } = useTasks();

  const [nowMinutes, setNowMinutes] = useState(() => readNowMinutes(user.timezone));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the day. ORDER MATTERS: the daily-routines call first, because the server creates
  // today's routine copies and their slots in it; only then is the schedule worth reading.
  const refresh = useCallback(async () => {
    setError('');
    try {
      await fetchDaily(today);
      await Promise.all([fetchDay(today, { force: true }), fetchToday(today)]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchDaily, fetchDay, fetchToday, today]);

  useEffect(() => {
    setLoading(true);
    refresh();
  }, [refresh]);

  // The 30-second clock. Only nowMinutes changes; the buckets below are recalculated from it.
  useEffect(() => {
    const timer = setInterval(() => setNowMinutes(readNowMinutes(user.timezone)), TICK_MS);
    return () => clearInterval(timer);
  }, [user.timezone]);

  // The join: slots + today's free tasks + routine items that never got a slot, in ONE shape.
  const items = useMemo(() => {
    const slots = (scheduleByDate[today] ?? []).map((slot) => normalizeDayItem('slot', slot));
    // The filter: a task added for another day is in the list too, and at midnight today changes.
    const freeTasks = todayTasks
      .filter((task) => task.scheduled_date === today)
      .map((task) => normalizeDayItem('task', task));
    const routineItems = routineItemsWithoutSlot(instancesByDate[today] ?? []);
    return [...slots, ...freeTasks, ...routineItems];
  }, [scheduleByDate, instancesByDate, todayTasks, today]);

  const buckets = useMemo(() => bucketDayItems(items, nowMinutes), [items, nowMinutes]);
  const summary = useMemo(() => summarizeDay(items, nowMinutes), [items, nowMinutes]);

  // One function for every button on the page. It sends the change to the right place:
  // a slot, a free task, or a routine item ('missed' becomes 'skipped' for an item).
  const setStatus = useCallback(
    async (item, status) => {
      if (item.kind === 'slot') await updateSlotStatus(item.id, status);
      else if (item.kind === 'task') await updateTaskStatus(item.id, status);
      else await setItemStatus(item.instanceId, item.id, status === 'missed' ? 'skipped' : status, today);
    },
    [updateSlotStatus, updateTaskStatus, setItemStatus, today],
  );

  return { today, nowMinutes, loading, error, refresh, items, buckets, summary, setStatus };
}
