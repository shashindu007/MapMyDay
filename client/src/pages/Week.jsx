// MapMyDay · client/src/pages/Week.jsx
// The weekly recap, this week as seven legs with one day open below, and the stamp book.
// Steps 3.8, UI-08, UI-12 · Week 3 · docs/design/UI-08-week-and-recap.md

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getWeekly } from '../api/analytics';
import { listTasks } from '../api/tasks';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import StampBook from '../components/course/StampBook';
import WeekLegs from '../components/course/WeekLegs';
import WeekRecap from '../components/course/WeekRecap';
import { useAuth } from '../context/AuthContext';
import { useRoutines } from '../context/RoutineContext';
import { useSchedule } from '../context/ScheduleContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import useStreak from '../hooks/useStreak';
import { addDays, countWords, dayLabel, formatDay, todayIn, weekRange } from '../utils/dates';
import { routineItemsWithoutSlot } from '../utils/dayItems';
import { pickRecap, showsLastWeek } from '../utils/recap';
import '../styles/course.css';

const DONE = 'completed';

const NO_TIME = '—';
// In time order, and what has no time after that.
const byTime = (a, b) => Number(a.time === NO_TIME) - Number(b.time === NO_TIME) || a.time.localeCompare(b.time);

// The word on a row. Nothing for a plan that is still to come: every row would say the same.
const wordFor = (status, isPast) => {
  if (status === DONE) return 'Done';
  if (status === 'skipped') return 'Skipped';
  if (status === 'missed' || status === 'cancelled') return 'Missed';
  return isPast ? 'Open' : null;
};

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
  const { routines, fetchRoutines, instancesByDate, fetchDaily } = useRoutines();
  const { openEditor } = useScheduleEditor();

  const today = todayIn(user.timezone);
  const { start, end } = weekRange(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const course = useStreak(today); // the streak and the stamps; null while loading or switched off
  const [weekTasks, setWeekTasks] = useState([]);
  const [reports, setReports] = useState({ thisWeek: null, lastWeek: null }); // the numbers of each day
  const [chosen, setChosen] = useState(null); // the day the user pressed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // A plain function: both effects below re-register when the day changes, so there is
  // no need to memoize it (today is plain text like '2026-11-08').
  const load = async () => {
    setError('');
    try {
      // Today's routines first: this makes their steps and slots, so the week below has them, like
      // the Today page. NEVER for another day: it would put steps on a rest day that is over.
      await fetchDaily(today).catch(() => {});
      // The numbers are extra: if they fail, the week itself still shows.
      const report = (date) => getWeekly(date).catch(() => null);
      const [, taskData, thisWeek, lastWeek] = await Promise.all([
        fetchRange(start, end),
        listTasks({ date_from: start, date_to: end }),
        report(start),
        showsLastWeek(today) ? report(addDays(start, -1)) : null,
        fetchRoutines(), // the names of what will run on the later days
      ]);
      setWeekTasks(taskData.tasks);
      setReports({ thisWeek, lastWeek });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  // Come back to the tab: load fresh numbers (the guide: not on a timer).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  // Everything of this week in one list per day: that day's slots plus its free tasks.
  // Calculated on every render: seven short lists, so there is nothing worth caching.
  const byDay = Object.fromEntries(days.map((d) => [d, []]));
  for (const d of days) {
    for (const slot of scheduleByDate[d] ?? []) {
      byDay[d].push({ key: `s-${slot.id}`, time: slot.slot_start_time, title: slot.title, status: slot.status });
    }
  }
  for (const task of weekTasks) {
    byDay[task.scheduled_date]?.push({ key: `t-${task.id}`, time: task.scheduled_time ?? NO_TIME, title: task.title, status: task.status });
  }
  // Steps of today's routines without a time: Today lists them, so they are listed here too.
  for (const item of routineItemsWithoutSlot(instancesByDate[today] ?? [])) {
    byDay[today].push({ key: item.key, time: NO_TIME, title: item.title, status: item.status });
  }
  for (const d of days) byDay[d].sort(byTime);

  // The same steps on the days before: only their number is known, and that is enough to count them.
  const stepsOf = (d) => {
    const row = d < today ? reports.thisWeek?.days.find((r) => r.date === d) : null;
    return { total: row?.routine_total ?? 0, done: row?.routine_completed ?? 0 };
  };

  // "Planned": a routine that will run on a later day of this week (its copy does not exist yet).
  const plannedFor = (d) => (d > today ? routines.filter((r) => r.is_active && runsOn(r.recurrence, d)) : []);

  const counts = days.map((date) => {
    const steps = stepsOf(date);
    const planned = plannedFor(date).reduce((sum, routine) => sum + routine.items.length, 0);
    return {
      date,
      total: byDay[date].length + steps.total + planned,
      done: byDay[date].filter((x) => x.status === DONE).length + steps.done,
    };
  });
  const total = counts.reduce((sum, day) => sum + day.total, 0);
  const done = counts.reduce((sum, day) => sum + day.done, 0);

  const open = days.includes(chosen) ? chosen : today; // a new week starts on its own today again
  const steps = stepsOf(open);
  const isEmpty = counts.find((day) => day.date === open).total === 0;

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
          {reports.thisWeek && <WeekRecap {...pickRecap(today, reports.thisWeek.days, reports.lastWeek?.days)} />}

          <section className="card week-card" aria-labelledby="week-title">
            <h2 id="week-title">
              Day by day <span className="task-group-date">{total === 0 ? 'Nothing planned yet' : `${done} of ${total} done`}</span>
            </h2>
            <WeekLegs days={counts} today={today} open={open} onOpen={setChosen} />

            <div className="week-day">
              <div className="week-day-head">
                <h3>
                  {dayLabel(open, today)} <span className="task-group-date">{formatDay(open)}</span>
                </h3>
                {open === today && <Link to="/today">Open Today</Link>}
                {open > today && (
                  <Button variant="secondary" onClick={() => openEditor(open)}>
                    Plan this day
                  </Button>
                )}
              </div>
              {isEmpty ? (
                <p className="page-note">{open < today ? 'A rest day: nothing was planned.' : 'Nothing planned yet.'}</p>
              ) : (
                <ul className="week-list">
                  {byDay[open].map((x) => {
                    const word = wordFor(x.status, open < today);
                    return (
                      <li key={x.key} className={x.status === DONE ? 'week-row done' : 'week-row'}>
                        <span className="task-time">{x.time}</span>
                        <span className="task-title">{x.title}</span>
                        {word && <span className={x.status === DONE ? 'badge badge-completed' : 'badge'}>{word}</span>}
                      </li>
                    );
                  })}
                  {/* A routine that WILL run on this later day; its copy is made when the day comes. */}
                  {plannedFor(open).map((routine) => (
                    <li key={`p-${routine.id}`} className="week-row">
                      <span className="task-time">{NO_TIME}</span>
                      <span className="task-title">
                        {routine.name} <span className="task-group-date">{countWords(routine.items.length, 'step')}</span>
                      </span>
                      <span className="badge">Routine</span>
                    </li>
                  ))}
                  {steps.total > 0 && (
                    <li className="week-row">
                      <span className="task-time">{NO_TIME}</span>
                      <span className="task-title">{countWords(steps.total, 'routine step')} without a time</span>
                      <span className={steps.done === steps.total ? 'badge badge-completed' : 'badge'}>{steps.done > 0 ? `${steps.done} done` : 'Open'}</span>
                    </li>
                  )}
                </ul>
              )}
            </div>
          </section>

          {course && <StampBook streak={course.streak} stamps={course.stamps} />}
        </>
      )}
    </section>
  );
}
