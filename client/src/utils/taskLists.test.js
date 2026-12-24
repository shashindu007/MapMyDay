// MapMyDay · client/src/utils/taskLists.test.js
// Tests for the two task lists: a load fills one, a change reaches both.
// BUG-008 · docs/bugs/BUG-008-tasks-page-shows-only-today.md

import { describe, expect, it } from 'vitest';
import { NO_TASKS, taskListsReducer } from './taskLists';

const bank = { id: '1', title: 'Call the bank', scheduled_date: '2026-12-24', status: 'pending' };
const bill = { id: '2', title: 'Pay the bill', scheduled_date: '2026-12-23', status: 'pending' };

const run = (...actions) => actions.reduce(taskListsReducer, NO_TASKS);
const loadLog = { type: 'loaded', list: 'log', tasks: [bank, bill] };
const loadToday = { type: 'loaded', list: 'today', tasks: [bank] };
const ids = (tasks) => tasks.map((t) => t.id);

describe('loading', () => {
  it('keeps the 7 days of the Tasks page when the reminders load today, in either order (BUG-008)', () => {
    for (const lists of [run(loadLog, loadToday), run(loadToday, loadLog)]) {
      expect(ids(lists.log)).toEqual(['1', '2']);
      expect(ids(lists.today)).toEqual(['1']);
    }
  });

  it('replaces the old content of the list it loads', () => {
    const lists = run(loadLog, { type: 'loaded', list: 'log', tasks: [bill] });
    expect(ids(lists.log)).toEqual(['2']);
  });
});

describe('a change reaches both lists', () => {
  it('completes a task in both', () => {
    const lists = run(loadLog, loadToday, { type: 'changed', task: { ...bank, status: 'completed' } });
    expect(lists.log[0].status).toBe('completed');
    expect(lists.today[0].status).toBe('completed');
  });

  it('does not add a changed task to a list that does not have it', () => {
    const lists = run(loadLog, loadToday, { type: 'changed', task: { ...bill, status: 'completed' } });
    expect(ids(lists.today)).toEqual(['1']);
  });

  it('adds a new task to both, and only once if the answer arrives twice', () => {
    const gym = { id: '3', title: 'Gym', scheduled_date: '2026-12-24', status: 'pending' };
    const lists = run(loadLog, loadToday, { type: 'added', task: gym }, { type: 'added', task: gym });
    expect(ids(lists.log)).toEqual(['3', '1', '2']);
    expect(ids(lists.today)).toEqual(['3', '1']);
  });

  it('deletes a task from both', () => {
    const lists = run(loadLog, loadToday, { type: 'deleted', id: '1' });
    expect(ids(lists.log)).toEqual(['2']);
    expect(lists.today).toEqual([]);
  });
});
