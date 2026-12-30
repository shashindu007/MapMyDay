// MapMyDay · client/src/utils/taskGroups.test.js
// Tests for the tabs and groups of the Tasks page.
// UI-09 · docs/design/UI-09-tasks.md

import { describe, expect, it } from 'vitest';
import { doneTime, fromWords, groupAll, groupDone, groupTodo, moveToToday, splitTasks, taskQueries } from './taskGroups';

const TODAY = '2026-12-24'; // a Thursday
const ZONE = 'Asia/Colombo'; // UTC+5:30
const task = (title, scheduled_date, more = {}) => ({ id: title, title, scheduled_date, scheduled_time: null, status: 'pending', completed_at: null, ...more });
const done = (title, day, completed_at) => task(title, day, { status: 'completed', completed_at });
const shape = (groups) => groups.map((g) => [g.key, g.tasks.map((t) => t.title)]);
const titles = (tasks) => tasks.map((t) => t.title);

describe('splitTasks', () => {
  it('puts every open task in To do: late, today, later and without a day', () => {
    const list = [task('Old', '2026-01-05'), task('Now', TODAY), task('Later', '2027-02-01'), task('Some day', null)];
    expect(titles(splitTasks(list, TODAY, ZONE).todo)).toEqual(['Old', 'Now', 'Later', 'Some day']);
  });

  it('puts a task in Done by the day it was finished, not the day it was planned for', () => {
    const list = [done('Late but done', '2026-01-05', '2026-12-24T03:00:00Z'), done('No day', null, '2026-12-20T03:00:00Z'), done('Long ago', '2026-12-10', '2026-12-10T03:00:00Z')];
    expect(titles(splitTasks(list, TODAY, ZONE).done)).toEqual(['Late but done', 'No day']);
  });

  it("counts the 7 days in the user's own timezone", () => {
    // 19:00 UTC on the 17th is 00:30 on the 18th in Colombo: the first of the 7 days.
    const list = [done('In', null, '2026-12-17T19:00:00Z'), done('Out', null, '2026-12-17T18:00:00Z')];
    expect(titles(splitTasks(list, TODAY, ZONE).done)).toEqual(['In']);
  });

  it('shows missed tasks of these days only in All', () => {
    const list = [task('Missed', '2026-12-22', { status: 'missed' }), task('Missed long ago', '2026-11-22', { status: 'missed' }), task('Open', TODAY)];
    const tabs = splitTasks(list, TODAY, ZONE);
    expect(titles(tabs.todo)).toEqual(['Open']);
    expect(tabs.done).toEqual([]);
    expect(titles(tabs.all)).toEqual(['Missed', 'Open']);
  });
});

describe('groups', () => {
  it('To do: late first with the oldest on top, then by date, then without a day', () => {
    const list = [task('No day', null), task('Next week', '2026-12-31'), task('Yesterday', '2026-12-23'), task('Today', TODAY), task('Last month', '2026-11-20')];
    expect(shape(groupTodo(list, TODAY))).toEqual([
      ['late', ['Last month', 'Yesterday']],
      [TODAY, ['Today']],
      ['2026-12-31', ['Next week']],
      ['none', ['No day']],
    ]);
  });

  it('sorts a day by time, and puts tasks without a time after them', () => {
    const list = [task('B', TODAY), task('Noon', TODAY, { scheduled_time: '12:00' }), task('A', TODAY), task('Nine', TODAY, { scheduled_time: '09:00' })];
    expect(shape(groupTodo(list, TODAY))).toEqual([[TODAY, ['Nine', 'Noon', 'A', 'B']]]);
  });

  it('Done: by the day of finishing, newest first', () => {
    const list = [done('Morning', TODAY, '2026-12-24T03:00:00Z'), done('Before', TODAY, '2026-12-22T03:00:00Z'), done('Evening', '2026-12-20', '2026-12-24T12:00:00Z')];
    expect(shape(groupDone(list, ZONE))).toEqual([
      [TODAY, ['Evening', 'Morning']],
      ['2026-12-22', ['Before']],
    ]);
  });

  it('All: newest day first, without a day last', () => {
    expect(shape(groupAll([task('None', null), task('Old', '2026-12-20'), task('New', TODAY)]))).toEqual([
      [TODAY, ['New']],
      ['2026-12-20', ['Old']],
      ['none', ['None']],
    ]);
  });
});

describe('words and changes', () => {
  it('says where a late task is from', () => {
    expect(fromWords('2026-12-23', TODAY)).toBe('From yesterday');
    expect(fromWords('2026-12-21', TODAY)).toBe('From Monday');
    expect(fromWords('2026-12-17', TODAY)).toContain('17'); // last Thursday: "From Thursday" could mean today
  });

  it("gives the finishing time in the user's timezone", () => {
    expect(doneTime(done('X', TODAY, '2026-12-24T03:00:00Z'), ZONE)).toBe('08:30');
    expect(doneTime(done('X', TODAY, null), ZONE)).toBe('');
  });

  it('moves to today, and drops a time that is already over', () => {
    const now = `${TODAY}T14:00`;
    expect(moveToToday(task('X', '2026-12-21', { scheduled_time: '16:00' }), now)).toEqual({ scheduled_date: TODAY });
    expect(moveToToday(task('X', '2026-12-21', { scheduled_time: '09:00' }), now)).toEqual({ scheduled_date: TODAY, scheduled_time: null });
    expect(moveToToday(task('X', '2026-12-21'), now)).toEqual({ scheduled_date: TODAY });
  });

  it('asks the server for one day more than it shows, because the server counts in UTC', () => {
    expect(taskQueries(TODAY)[2]).toEqual({ status: 'completed', completed_from: '2026-12-17' });
  });
});
