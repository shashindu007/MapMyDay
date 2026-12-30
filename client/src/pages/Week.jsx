// MapMyDay · client/src/pages/Week.jsx
// This week: totals, daily strip, the stamp book, one row per day.
// Step 3.8, UI-12 · Week 3 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';
import { getWeekly } from '../api/analytics';
import { listTasks } from '../api/tasks';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import StampBook from '../components/course/StampBook';
import { useAuth } from '../context/AuthContext';
import { useRoutines } from '../context/RoutineContext';
import { useSchedule } from '../context/ScheduleContext';
import useStreak from '../hooks/useStreak';
import { addDays, countWords, dayLabel, formatDay, formatMinutes, todayIn, weekRange } from '../utils/dates';
import '../styles/course.css';

const DONE = 'completed';
const GONE = ['missed', 'cancelled', 'skipped'];

// Does this routine run on this date? The same rule the server uses (routineService.js).
const runsOn = (recurrence, date) => {
  if (recurrence.start_date && date < recurrence.start_date) return false;
  if (recurrence.end_date && date > recurrence.end_date) return false;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (recurrence.type === 'daily') return true;
  if (recurrence.type === 'weekdays') return weekday >= 1 && weekday <= 5;
  if (recurrence.type === 'weekends') return weekday === 0 || weekday === 6;
  return recurrence.days_of_week.includes(weekday);
};

export default function Week() {
  const { user } = useAuth();
  const { scheduleByDate, fetchRange } = useSchedule();
  const { routines, fetchRoutines } = useRoutines();

  const today = todayIn(user.timezone);
  const { start, end } = weekRange(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const course = useStreak(today); // the streak and the stamps; null while loading or switched off
  const [weekTasks, setWeekTasks] = useState([]);
  const [focus, setFocus] = useState(null); // this week's focus totals (Step 4.5)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // A plain function: both effects below re-register when the week changes, so there is
  // no need to memoize it (start and end are plain text like '2026-11-08').
  const load = async () => {
    setError('');
    try {
      const [, taskData] = await Promise.all([fetchRange(start, end), listTasks({ date_from: start, date_to: end })]);
      setWeekTasks(taskData.tasks);
      fetchRoutines();
      // The focus numbers are extra: if they fail, the week itself still shows.
      getWeekly(start).then((report) => setFocus(report.totals), () => setFocus(null));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end]);

  // Come back to the tab: load fresh numbers (the guide: not on a timer).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end]);

  // Everything of this week in one list per day: that day's slots plus its free tasks.
  // Calculated on every render: seven short lists, so there is nothing worth caching.
  const byDay = Object.fromEntries(days.map((d) => [d, []]));
  for (const d of days) {
    for (const slot of scheduleByDate[d] ?? []) {
      byDay[d].push({ key: `s-${slot.id}`, time: slot.slot_start_time, title: slot.title, status: slot.status });
    }
  }
  for (const task of weekTasks) {
    byDay[task.scheduled_date]?.push({ key: `t-${task.id}`, time: task.scheduled_time ?? '—', title: task.title, status: task.status });
  }
  for (const d of days) byDay[d].sort((a, b) => a.time.localeCompare(b.time));

  const all = days.flatMap((d) => byDay[d]);
  const done = all.filter((x) => x.status === DONE).length;
  const remaining = all.filter((x) => x.status !== DONE && !GONE.includes(x.status)).length;
  const percent = all.length === 0 ? 0 : Math.round((done / all.length) * 100);

  // "Planned": a routine that will run on a later day of this week (its copy does not exist yet).
  const plannedFor = (d) =>
    d > today ? routines.filter((r) => r.is_active && runsOn(r.recurrence, d)).map((r) => r.name) : [];

  if (loading) return <Spinner label="Loading your week…" />;

  return (
    <section className="page">
      <h1>Week</h1>
      <p className="page-note">
        {formatDay(start)} to {formatDay(end)}
      </p>

      {error ? (
        <div className="card tasks-empty">
          <p className="form-error" role="alert">
            {error}
          </p>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <div className="card today-summary">
            <p className="today-summary-line">
              <strong>{done} completed</strong>
              <span className="task-group-date"> · {remaining} remaining · {percent}% of the week</span>
            </p>
            {focus && (
              <p className="page-note">
                Focus: {formatMinutes(focus.focus_minutes)} in {countWords(focus.focus_sessions, 'session')} · {focus.focus_success_rate}% run to the end
              </p>
            )}
            <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Week progress">
              <div className="progress-fill" style={{ width: `${percent}%` }} />
            </div>
          </div>

          {/* The strip: one small cell per day with its own bar. */}
          <div className="week-strip">
            {days.map((d) => {
              const list = byDay[d];
              const dayDone = list.filter((x) => x.status === DONE).length;
              const p = list.length === 0 ? 0 : Math.round((dayDone / list.length) * 100);
              return (
                <div key={d} className={d === today ? 'week-cell today' : 'week-cell'}>
                  <span className="week-cell-name">{formatDay(d).split(',')[0].slice(0, 3)}</span>
                  <span className="week-cell-count">
                    {dayDone}/{list.length}
                  </span>
                  <div className="progress">
                    <div className="progress-fill" style={{ width: `${p}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {course && <StampBook streak={course.streak} stamps={course.stamps} />}

          {days.map((d) => (
            <section key={d} className="task-group">
              <h2 className="task-group-title">
                {dayLabel(d, today)} <span className="task-group-date">{formatDay(d)}</span>
              </h2>
              {byDay[d].length === 0 && plannedFor(d).length === 0 ? (
                <p className="page-note">Nothing planned.</p>
              ) : (
                <ul className="task-list">
                  {byDay[d].map((x) => (
                    <li key={x.key} className={x.status === DONE ? 'task-card done week-row' : 'task-card week-row'}>
                      <span className="task-time">{x.time}</span>
                      <span className="task-title">{x.title}</span>
                      <span className={`badge badge-${x.status}`}>{x.status.replace('_', ' ')}</span>
                    </li>
                  ))}
                  {/* A routine that WILL run on this later day; its copy is made when the day is opened. */}
                  {plannedFor(d).map((name) => (
                    <li key={`p-${name}`} className="task-card week-row planned">
                      <span className="task-time">—</span>
                      <span className="task-title">{name}</span>
                      <span className="badge">Planned</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </>
      )}
    </section>
  );
}
