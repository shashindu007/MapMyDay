// MapMyDay · client/src/context/ScheduleContext.jsx
// Cache of slots by date: scheduleByDate['2026-10-26'].
// Step 3.3 · Week 3 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as schedulesApi from '../api/schedules';
import { addDays } from '../utils/dates';

const ScheduleContext = createContext(null);

// The cache: { '2026-11-13': [slot, slot], '2026-11-14': [] }.
// A date that is NOT a key has never been loaded. A date with [] was loaded and is empty.
// Pages read from the cache; a fetch fills it. So Today, the editor and Week all see the same day.
export function ScheduleProvider({ children }) {
  const [scheduleByDate, setScheduleByDate] = useState({});

  // A ref mirror, so fetchDay can look into the cache without being rebuilt on every change.
  const cacheRef = useRef({});
  useEffect(() => {
    cacheRef.current = scheduleByDate;
  }, [scheduleByDate]);

  // Loads one day into the cache. Already cached: give it back without a request,
  // unless force is set (after a save elsewhere, or a visibility refresh).
  const fetchDay = useCallback(async (date, { force = false } = {}) => {
    if (!force && cacheRef.current[date]) return cacheRef.current[date];
    const data = await schedulesApi.getDay(date);
    setScheduleByDate((cache) => ({ ...cache, [date]: data.slots }));
    return data.slots;
  }, []);

  // Loads many days at once (the Week page). Every day in the range becomes a cache key,
  // including the empty ones, so nothing is asked for twice.
  const fetchRange = useCallback(async (start, end) => {
    const { slots } = await schedulesApi.getRange(start, end);
    const byDate = {};
    for (let day = start; day <= end; day = addDays(day, 1)) byDate[day] = [];
    for (const slot of slots) byDate[slot.scheduled_date].push(slot);
    setScheduleByDate((cache) => ({ ...cache, ...byDate }));
    return byDate;
  }, []);

  // Replaces a whole day on the server, then in the cache. A refused save changes neither.
  const saveDay = useCallback(async (date, slots) => {
    const data = await schedulesApi.saveDay(date, slots);
    setScheduleByDate((cache) => ({ ...cache, [date]: data.slots }));
    return data.slots;
  }, []);

  // One changed slot: copy the server's answer over the old one in its day.
  // Also used from outside (Step 4.2): a finished focus session sends back the slot it completed.
  const applySlot = useCallback(
    (slot) =>
      setScheduleByDate((cache) => ({
        ...cache,
        [slot.scheduled_date]: (cache[slot.scheduled_date] ?? []).map((s) => (s.id === slot.id ? slot : s)),
      })),
    [],
  );

  const updateSlot = useCallback(
    async (id, fields) => {
      const { slot } = await schedulesApi.updateSlot(id, fields);
      applySlot(slot);
      return slot;
    },
    [applySlot],
  );

  const updateSlotStatus = useCallback(
    async (id, status) => {
      const { slot } = await schedulesApi.updateSlotStatus(id, status);
      applySlot(slot);
      return slot;
    },
    [applySlot],
  );

  const deleteSlot = useCallback(async (id, date) => {
    await schedulesApi.deleteSlot(id);
    setScheduleByDate((cache) => ({ ...cache, [date]: (cache[date] ?? []).filter((s) => s.id !== id) }));
  }, []);

  const value = useMemo(
    () => ({ scheduleByDate, fetchDay, fetchRange, saveDay, applySlot, updateSlot, updateSlotStatus, deleteSlot }),
    [scheduleByDate, fetchDay, fetchRange, saveDay, applySlot, updateSlot, updateSlotStatus, deleteSlot],
  );
  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

export const useSchedule = () => {
  const value = useContext(ScheduleContext);
  if (!value) throw new Error('useSchedule must be used inside <ScheduleProvider>');
  return value;
};
