// MapMyDay · client/src/hooks/useTodayItems.js
// Joins slots, tasks and routine items for today into one list.
// Step 3.7, BUG-008, UI-07, UI-15 · Week 3 · docs/FILE-STRUCTURE.md

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRoutines } from '../context/RoutineContext';
import { useSchedule } from '../context/ScheduleContext';
import { useTasks } from '../context/TaskContext';
import { todayIn, wallTime } from '../utils/dates';
import { bucketDayItems, joinDay, summarizeDay } from '../utils/dayItems';

const TICK_MS = 30 * 1000;

export const readNowMinutes = (timeZone) => {
  const time = wallTime(timeZone).slice(11); // 'HH:MM'
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
};

// The minutes since midnight in the user's timezone, new every 30 seconds.
export const useNowMinutes = (timeZone) => {
  const [nowMinutes, setNowMinutes] = useState(() => readNowMinutes(timeZone));
  useEffect(() => {
    const timer = setInterval(() => setNowMinutes(readNowMinutes(timeZone)), TICK_MS);
    return () => clearInterval(timer);
  }, [timeZone]);
  return nowMinutes;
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

  const nowMinutes = useNowMinutes(user.timezone); // the buckets below are calculated from it
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadedDay, setLoadedDay] = useState(null);

  // Load the day. ORDER MATTERS: the daily-routines call first, because the server creates
  // today's routine copies and their slots in it; only then is the schedule worth reading.
  // The error stays until a load works, so the page never shows a day without its plan meanwhile.
  const refresh = useCallback(async () => {
    try {
      await fetchDaily(today);
      await Promise.all([fetchDay(today, { force: true }), fetchToday(today)]);
      setLoadedDay(today);
      setError('');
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

  // The join: slots + today's free tasks + routine items that never got a slot, in ONE shape.
  // Week and Calendar use the same function, so every page has the same number for a day.
  const items = useMemo(
    () => joinDay({ date: today, slots: scheduleByDate[today], tasks: todayTasks, instances: instancesByDate[today] }),
    [scheduleByDate, instancesByDate, todayTasks, today],
  );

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

  // isLoaded: the items are really today's. After a load that failed, "no items" does not mean a free day.
  const isLoaded = loadedDay === today;
  return { today, nowMinutes, loading, isLoaded, error, refresh, items, buckets, summary, setStatus };
}
