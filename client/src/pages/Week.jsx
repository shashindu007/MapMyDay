// MapMyDay · client/src/pages/Week.jsx
// The weekly recap, this week as seven legs with one day open below, and the stamp book.
// Steps 3.8, UI-07, UI-08, UI-12, UI-15 · Week 3 · docs/design/UI-08-week-and-recap.md

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getWeekly } from '../api/analytics';
import { listAllTasks } from '../api/tasks';
import Button from '../components/common/Button';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import DayPlan from '../components/course/DayPlan';
import StampBook from '../components/course/StampBook';
import WeekLegs from '../components/course/WeekLegs';
import WeekRecap from '../components/course/WeekRecap';
import { useAuth } from '../context/AuthContext';
import { useRoutines } from '../context/RoutineContext';
import { useSchedule } from '../context/ScheduleContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import useStreak from '../hooks/useStreak';
import { addDays, dayLabel, formatDay, todayIn, weekRange } from '../utils/dates';
import { dayOf } from '../utils/dayItems';
import { pickRecap, showsLastWeek } from '../utils/recap';
import '../styles/course.css';

export default function Week() {
  const { user } = useAuth();
  const { scheduleByDate, fetchRange } = useSchedule();
  const { routines, fetchRoutines, instancesByDate, fetchDaily } = useRoutines();
  const { openEditor } = useScheduleEditor();

  const today = todayIn(user.timezone);
  const { start, end } = weekRange(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const course = useStreak(today); // the streak and the stamps; nothing while loading or switched off
  const [weekTasks, setWeekTasks] = useState([]);
  const [reports, setReports] = useState({ thisWeek: null, lastWeek: null }); // the numbers of each day
  const [chosen, setChosen] = useState(null); // the day the user pressed
  const [loadedWeek, setLoadedWeek] = useState(null); // the first day of the week that is loaded
  const [error, setError] = useState('');

  // A plain function: both effects below re-register when the day changes, so there is
  // no need to memoize it (today is plain text like '2026-11-08').
  // The error stays until a load works, so the page never calls a day it could not load a rest day.
  const load = async () => {
    try {
      // Today's routines first: this makes their steps and slots, so the week below has them, like
      // the Today page. NEVER for another day: it would put steps on a rest day that is over.
      await fetchDaily(today).catch(() => {});
      // The numbers are extra: if they fail, the week itself still shows.
      const report = (date) => getWeekly(date).catch(() => null);
      const [, tasks, thisWeek, lastWeek] = await Promise.all([
        fetchRange(start, end),
        listAllTasks({ date_from: start, date_to: end }),
        report(start),
        showsLastWeek(today) ? report(addDays(start, -1)) : null,
        fetchRoutines(), // the names of what will run on the later days
      ]);
      setWeekTasks(tasks);
      setReports({ thisWeek, lastWeek });
      setLoadedWeek(start);
      setError('');
    } catch (err) {
      setError(err.message);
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

  // Calculated on every render: seven short lists, so there is nothing worth caching.
  const plans = days.map((date) =>
    dayOf({
      date,
      today,
      slots: scheduleByDate[date],
      tasks: weekTasks,
      instances: instancesByDate[date],
      routines,
      row: reports.thisWeek?.days.find((day) => day.date === date),
    }),
  );
  const total = plans.reduce((sum, day) => sum + day.total, 0);
  const done = plans.reduce((sum, day) => sum + day.done, 0);

  const open = days.includes(chosen) ? chosen : today; // a new week starts on its own today again
  const plan = plans.find((day) => day.date === open);

  const isLoaded = loadedWeek === start;

  return (
    <section className="page">
      <h1>Week</h1>
      <p className="page-note">
        {formatDay(start)} to {formatDay(end)}
      </p>

      {error && <LoadError what="Your week" error={error} isOld={isLoaded} onRetry={load} />}

      {!isLoaded && !error && (
        <Spinner label="Loading your week…">
          <Blank rem={10} />
          <Blank rem={30} className="week-card" />
          <Blank rem={10} className="stamp-book" />
        </Spinner>
      )}

      {isLoaded && (
        <>
          {reports.thisWeek && <WeekRecap {...pickRecap(today, reports.thisWeek.days, reports.lastWeek?.days)} />}

          <section className="card week-card" aria-labelledby="week-title">
            <h2 id="week-title">
              Day by day <span className="task-group-date">{total === 0 ? 'Nothing planned yet' : `${done} of ${total} done`}</span>
            </h2>
            <WeekLegs days={plans} today={today} open={open} onOpen={setChosen} />

            <div className="week-day">
              <div className="week-day-head">
                <h3>
                  {dayLabel(open, today)} <span className="task-group-date">{formatDay(open)}</span>
                </h3>
                {/* A day without a plan has one next step, today too. */}
                {open === today && plan.total > 0 && <Link to="/today">Open Today</Link>}
                {(open > today || (open === today && plan.total === 0)) && (
                  <Button variant="secondary" onClick={() => openEditor(open)}>
                    Plan this day
                  </Button>
                )}
              </div>
              {plan.total === 0 ? (
                <p className="page-note">{open < today ? 'A rest day: nothing was planned.' : 'Nothing planned yet.'}</p>
              ) : (
                <DayPlan day={plan} today={today} />
              )}
            </div>
          </section>

          {course && <StampBook streak={course.streak} stamps={course.stamps} />}
        </>
      )}
    </section>
  );
}
