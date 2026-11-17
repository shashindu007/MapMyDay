// MapMyDay · client/src/context/TaskContext.jsx
// The task list and the functions that change it.
// Step 2.8 · Week 2 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import * as tasksApi from '../api/tasks';

const TaskContext = createContext(null);

// Holds only the raw list from the server. Filtered lists, groups and counts are not kept here:
// a page calculates them from this list, so they can never disagree with it.
export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true); // true until the first load ends
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  // useCallback: the same function on every render, so a page can list it in a useEffect without a loop.
  const fetchTasks = useCallback(async (filters) => {
    // Two loads can overlap (StrictMode runs effects twice in development). Only the newest may set state.
    const request = ++latestRequest.current;
    setLoading(true);
    setError('');
    try {
      // The server sends 100 tasks per page, so keep asking until the last page.
      const all = [];
      let page = 1;
      let pages = 1;
      do {
        const data = await tasksApi.listTasks({ ...filters, page });
        all.push(...data.tasks);
        pages = data.pages;
        page += 1;
      } while (page <= pages);

      if (request === latestRequest.current) setTasks(all);
    } catch (err) {
      if (request === latestRequest.current) setError(err.message);
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, []);

  // Each change waits for the server, then copies the server's answer into the list.
  // On an error the list stays as it was, and the caller gets the error to show.
  const createTask = useCallback(async (fields) => {
    const { task } = await tasksApi.createTask(fields);
    setTasks((current) => [task, ...current]);
    return task;
  }, []);

  // A task the server made by itself (Step 4.2: a finished ad-hoc focus session). Put it in the
  // list, or replace it if it is already there (the same answer can arrive twice).
  const applyTask = useCallback((task) => {
    setTasks((current) => [task, ...current.filter((t) => t.id !== task.id)]);
  }, []);

  const updateTaskStatus = useCallback(async (id, status) => {
    const { task } = await tasksApi.updateTaskStatus(id, status);
    setTasks((current) => current.map((t) => (t.id === id ? task : t)));
    return task;
  }, []);

  const deleteTask = useCallback(async (id) => {
    await tasksApi.deleteTask(id);
    setTasks((current) => current.filter((t) => t.id !== id));
  }, []);

  // useMemo: a new value object only when something in it changed, so pages do not re-render for nothing.
  const value = useMemo(
    () => ({ tasks, loading, error, fetchTasks, createTask, applyTask, updateTaskStatus, deleteTask }),
    [tasks, loading, error, fetchTasks, createTask, applyTask, updateTaskStatus, deleteTask],
  );
  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export const useTasks = () => {
  const value = useContext(TaskContext);
  if (!value) throw new Error('useTasks must be used inside <TaskProvider>');
  return value;
};
