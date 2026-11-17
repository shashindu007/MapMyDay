// MapMyDay · client/src/context/RoutineContext.jsx
// Routine templates and daily instances.
// Steps 3.4, 3.5 · Week 3 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import * as routinesApi from '../api/routines';

const RoutineContext = createContext(null);

// Holds the raw list of routine templates. (Step 3.5 adds the daily instances next to it.)
export function RoutineProvider({ children }) {
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  const fetchRoutines = useCallback(async () => {
    // Two loads can overlap (StrictMode runs effects twice in development). Only the newest may set state.
    const request = ++latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const data = await routinesApi.listRoutines();
      if (request === latestRequest.current) setRoutines(data.routines);
    } catch (err) {
      if (request === latestRequest.current) setError(err.message);
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, []);

  // Each change waits for the server, then copies the server's answer into the list.
  const createRoutine = useCallback(async (fields) => {
    const { routine } = await routinesApi.createRoutine(fields);
    setRoutines((current) => [...current, routine].sort((a, b) => a.name.localeCompare(b.name)));
    return routine;
  }, []);

  const applyRoutine = (routine) =>
    setRoutines((current) => current.map((r) => (r.id === routine.id ? routine : r)));

  const updateRoutine = useCallback(async (id, fields) => {
    const { routine } = await routinesApi.updateRoutine(id, fields);
    applyRoutine(routine);
    return routine;
  }, []);

  const toggleRoutine = useCallback(async (id, isActive) => {
    const { routine } = await routinesApi.toggleRoutine(id, isActive);
    applyRoutine(routine);
    return routine;
  }, []);

  const deleteRoutine = useCallback(async (id) => {
    await routinesApi.deleteRoutine(id);
    setRoutines((current) => current.filter((r) => r.id !== id));
  }, []);

  // ---------- Daily instances (Step 3.5) ----------

  // { '2026-11-13': [instance, instance] }. Like the schedule cache: pages read, a fetch fills.
  const [instancesByDate, setInstancesByDate] = useState({});

  const fetchDaily = useCallback(async (date) => {
    const data = await routinesApi.getDailyRoutines(date);
    setInstancesByDate((cache) => ({ ...cache, [date]: data.instances }));
    return data.instances;
  }, []);

  // Complete, skip or reopen one item. The server also updates the item's slot,
  // so the page should refresh the schedule for that day afterwards.
  const setItemStatus = useCallback(async (instanceId, itemId, status, date) => {
    const { instance } = await routinesApi.setItemStatus(instanceId, itemId, status);
    setInstancesByDate((cache) => ({
      ...cache,
      [date]: (cache[date] ?? []).map((x) => (x.id === instance.id ? instance : x)),
    }));
    return instance;
  }, []);

  const value = useMemo(
    () => ({
      routines,
      loading,
      error,
      fetchRoutines,
      createRoutine,
      updateRoutine,
      toggleRoutine,
      deleteRoutine,
      instancesByDate,
      fetchDaily,
      setItemStatus,
    }),
    [routines, loading, error, fetchRoutines, createRoutine, updateRoutine, toggleRoutine, deleteRoutine, instancesByDate, fetchDaily, setItemStatus],
  );
  return <RoutineContext.Provider value={value}>{children}</RoutineContext.Provider>;
}

export const useRoutines = () => {
  const value = useContext(RoutineContext);
  if (!value) throw new Error('useRoutines must be used inside <RoutineProvider>');
  return value;
};
