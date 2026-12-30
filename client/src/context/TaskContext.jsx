// MapMyDay · client/src/context/TaskContext.jsx
// The task lists (today's, and the Tasks page's) and the functions that change them.
// Step 2.8, BUG-008, UI-09 · Week 2 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useMemo, useReducer, useRef, useState } from 'react';
import * as tasksApi from '../api/tasks';
import { NO_TASKS, taskListsReducer } from '../utils/taskLists';

const TaskContext = createContext(null);

// The server sends 100 tasks per page, so keep asking until the last page.
const loadAll = async (filters) => {
  const all = [];
  let page = 1;
  let pages = 1;
  do {
    const data = await tasksApi.listTasks({ ...filters, page });
    all.push(...data.tasks);
    pages = data.pages;
    page += 1;
  } while (page <= pages);
  return all;
};

// Holds only the raw lists from the server. Filtered lists, groups and counts are not kept here:
// a page calculates them from these lists, so they can never disagree with them.
//   tasks:      what the Tasks page asked for with fetchTasks. isLoaded and error belong to it.
//   todayTasks: today's tasks, for the Today page and the reminders, loaded with fetchToday.
export function TaskProvider({ children }) {
  const [lists, dispatch] = useReducer(taskListsReducer, NO_TASKS);
  const [error, setError] = useState('');
  const [isLoaded, setIsLoaded] = useState(false); // a load has worked: only then does an empty list mean "no tasks"
  // One counter for each list, so a load of one never cancels a load of the other.
  const latestRequest = useRef(0);
  const latestToday = useRef(0);

  // queries: a list of filters. The answers are put together, and a task that is in two of them stays once.
  // useCallback: the same function on every render, so a page can list it in a useEffect without a loop.
  // isRetry: after "Try again" the error stays until the load works, so its card does not come and go.
  const fetchTasks = useCallback(async (queries, { isRetry = false } = {}) => {
    // Two loads can overlap (StrictMode runs effects twice in development). Only the newest may set state.
    const request = ++latestRequest.current;
    if (!isRetry) setError('');
    try {
      const answers = await Promise.all(queries.map(loadAll));
      if (request !== latestRequest.current) return;
      const all = [...new Map(answers.flat().map((task) => [task.id, task])).values()];
      dispatch({ type: 'loaded', list: 'log', tasks: all });
      setIsLoaded(true);
      setError('');
    } catch (err) {
      if (request === latestRequest.current) setError(err.message);
    }
  }, []);

  // Today's tasks. An error goes to the caller: useTodayItems shows it with the errors of the day's other parts.
  const fetchToday = useCallback(async (today) => {
    const request = ++latestToday.current;
    const all = await loadAll({ scheduled_date: today });
    if (request === latestToday.current) dispatch({ type: 'loaded', list: 'today', tasks: all });
  }, []);

  // Each change waits for the server, then copies the server's answer into both lists.
  // On an error the lists stay as they were, and the caller gets the error to show.
  const createTask = useCallback(async (fields) => {
    const { task } = await tasksApi.createTask(fields);
    dispatch({ type: 'added', task });
    return task;
  }, []);

  // A task the server made by itself (Step 4.2: a finished ad-hoc focus session). Put it in the
  // lists, or replace it if it is already there (the same answer can arrive twice).
  const applyTask = useCallback((task) => dispatch({ type: 'added', task }), []);

  const updateTaskStatus = useCallback(async (id, status) => {
    const { task } = await tasksApi.updateTaskStatus(id, status);
    dispatch({ type: 'changed', task });
    return task;
  }, []);

  // fields: only what changes. 'added', not 'changed': a task that moves to today was not in today's list yet.
  const updateTask = useCallback(async (id, fields) => {
    const { task } = await tasksApi.updateTask(id, fields);
    dispatch({ type: 'added', task });
    return task;
  }, []);

  const deleteTask = useCallback(async (id) => {
    await tasksApi.deleteTask(id);
    dispatch({ type: 'deleted', id });
  }, []);

  // useMemo: a new value object only when something in it changed, so pages do not re-render for nothing.
  const value = useMemo(
    () => ({
      tasks: lists.log,
      todayTasks: lists.today,
      isLoaded,
      error,
      fetchTasks,
      fetchToday,
      createTask,
      applyTask,
      updateTaskStatus,
      updateTask,
      deleteTask,
    }),
    [lists, isLoaded, error, fetchTasks, fetchToday, createTask, applyTask, updateTaskStatus, updateTask, deleteTask],
  );
  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export const useTasks = () => {
  const value = useContext(TaskContext);
  if (!value) throw new Error('useTasks must be used inside <TaskProvider>');
  return value;
};
