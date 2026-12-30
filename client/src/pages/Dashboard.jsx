// MapMyDay · client/src/pages/Dashboard.jsx
// The Calendar page: a month with a mark on each day, the plan of the chosen day, tasks of the next 7 days.
// Steps 3.8, 5.8, UI-07, UI-15 · Weeks 3, 5 · docs/design/UI-07-calendar.md

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMonthly } from '../api/analytics';
import { listAllTasks, upcomingTasks } from '../api/tasks';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import Checkpoint from '../components/course/Checkpoint';
import DayPlan from '../components/course/DayPlan';
import { useAuth } from '../context/AuthContext';
import { useRoutines } from '../context/RoutineContext';
import { useSchedule } from '../context/ScheduleContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import useCalendarKeys from '../hooks/useCalendarKeys';
import { useNowMinutes } from '../hooks/useTodayItems';
import { addDays, dayLabel, dayParts, formatDay, monthGrid, monthRange, todayIn } from '../utils/dates';
import { dayOf, dotsFor, openItems } from '../utils/dayItems';
import { dayWords } from '../utils/recap';
import '../styles/course.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SHOWN_OPEN = 4; // for today only the next few: the Today page has them all
const SHOWN_TASKS = 3;

// The mark under a day's number: how full it is, or that everything on it is done.
// Only for the eye: the words of the button say it too.
function DayMark({ day, today }) {
  if (day.total > 0 && day.done === day.total && day.date <= today) return <Checkpoint state="done" number={1} />;
  return Array.from({ length: dotsFor(day.total) }, (_, i) => <i key={i} />);
}

export default function Dashboard() {
  const { user } = useAuth();
  const { openEditor } = useScheduleEditor();
  const { scheduleByDate, fetchRange } = useSchedule();
  const { routines, fetchRoutines, instancesByDate, fetchDaily } = useRoutines();
  const nowMinutes = useNowMinutes(user.timezone);

  const today = todayIn(user.timezone);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [loaded, setLoaded] = useState({ month: null, tasks: [], rows: [] }); // free tasks and day numbers
  // null until it is loaded, and 'failed': only a real answer may say "No open tasks".
  const [upcoming, setUpcoming] = useState(null);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  // One load per shown month: its slots (into the schedule cache), its free tasks and its numbers.
  const loadMonth = useCallback(
    async (m) => {
      const request = ++latestRequest.current; // ‹ › pressed fast: only the last month may be shown
      try {
        // Today's routines first: this makes their steps and slots, as on the Today page. NEVER for
        // another day: it would put steps on a rest day that is over (see dayOf in utils/dayItems.js).
        if (today.startsWith(m)) await fetchDaily(today).catch(() => {});
        const { start, end } = monthRange(m);
        const [, tasks, report] = await Promise.all([
          fetchRange(start, end),
          listAllTasks({ date_from: start, date_to: end }),
          getMonthly(m).catch(() => null), // extra: without it, only the steps of past days are missing
          fetchRoutines(), // what will run on the days to come
        ]);
        if (request !== latestRequest.current) return;
        setLoaded({ month: m, tasks, rows: report?.days ?? [] });
        setError('');
      } catch (err) {
        if (request === latestRequest.current) setError(err.message);
      }
    },
    [fetchDaily, fetchRange, fetchRoutines, today],
  );

  // Numbers that are there already stay when a later load fails.
  const loadUpcoming = useCallback(
    () =>
      upcomingTasks()
        .then(setUpcoming)
        .catch(() => setUpcoming((old) => old ?? 'failed')),
    [],
  );

  useEffect(() => {
    loadMonth(month);
  }, [month, loadMonth]);
  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  // Come back to the tab: load fresh numbers. A timer would waste requests; this does not.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        loadMonth(month);
        loadUpcoming();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [month, loadMonth, loadUpcoming]);

  // The chosen day goes along with the month. Its plan is only loaded for the month that is shown.
  const showMonth = (m) => {
    setMonth(m);
    setError(''); // it was about the other month
    setSelected(today.startsWith(m) ? today : `${m}-01`);
  };

  // Calculated on every render, like the Week page: at most 31 short lists.
  const isLoaded = loaded.month === month;
  const planOf = (date) =>
    dayOf({
      date,
      today,
      slots: scheduleByDate[date],
      tasks: loaded.tasks,
      instances: instancesByDate[date],
      routines,
      row: loaded.rows.find((day) => day.date === date),
    });

  const plan = planOf(selected);
  const open = selected === today ? openItems(plan.items, nowMinutes) : null;
  const hidden = open ? Math.max(0, open.length - SHOWN_OPEN) : 0;

  const days = monthGrid(month); // utils/dates.js, shared with the Wallet's spending calendar
  const { start, end } = monthRange(month);
  const monthWords = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
  const inShownMonth = (day) => day >= start && day <= end;

  // Step 5.8: one Tab stop, arrow keys between days, as in the Wallet's calendar (hooks/useCalendarKeys.js).
  // Until a key or a click reaches a day, the Tab stop is the chosen day, else today, else the 1st.
  let fallbackDay = start;
  if (inShownMonth(today)) fallbackDay = today;
  if (inShownMonth(selected)) fallbackDay = selected;
  const { dayProps, remember } = useCalendarKeys({ start, end, fallbackDay });

  return (
    <section className="page">
      <h1>Calendar</h1>
      <p className="page-note">Today is {formatDay(today)}.</p>

      {error && <LoadError what={monthWords} error={error} isOld={isLoaded} onRetry={() => Promise.all([loadMonth(month), loadUpcoming()])} />}

      <div className="dash-grid">
        {/* ---- The calendar ---- */}
        <div className="card dash-month">
          <div className="dash-cal-head">
            <Button variant="secondary" aria-label="Previous month" onClick={() => showMonth(addDays(`${month}-01`, -1).slice(0, 7))}>
              <Icon name="left" />
            </Button>
            <h2 className="dash-cal-month">{monthWords}</h2>
            <Button variant="secondary" aria-label="Next month" onClick={() => showMonth(addDays(monthRange(month).end, 1).slice(0, 7))}>
              <Icon name="right" />
            </Button>
          </div>
          <p id="dash-cal-help" className="settings-hint">
            Choose a day. More dots mean a fuller day. Arrow keys move between days.
          </p>
          {/* Step 5.8: a group of buttons. It was role="grid", which also needs rows and cells that
              this calendar does not have; a group of toggle buttons is the honest description. */}
          <div className="dash-cal" role="group" aria-label={`Days of ${monthWords}`} aria-describedby="dash-cal-help">
            {/* Each day says its own weekday, so these headings are only for the eye. */}
            {WEEKDAYS.map((w) => (
              <span key={w} className="dash-cal-weekday" aria-hidden="true">
                {w}
              </span>
            ))}
            {days.map((day) => {
              // Days of the last or next month only fill the grid, as in the Wallet's calendar.
              // ‹ and › change the month.
              if (!inShownMonth(day)) return <span key={day} className="dash-cal-blank" aria-hidden="true" />;

              const dayPlan = planOf(day);
              const classes = ['dash-cal-day', day === today ? 'today' : '', day === selected ? 'selected' : ''].filter(Boolean).join(' ');
              // Read out in full: "Tuesday, 3 November (today): 2 of 5 done". Only the number is seen;
              // the words around it are visually hidden, so what is heard contains what is seen.
              const { before, number, after } = dayParts(day);
              const todayWord = day === today ? ' (today)' : '';
              const words = isLoaded ? `: ${dayWords(dayPlan, today)}` : '';
              return (
                <button
                  key={day}
                  {...dayProps(day)}
                  type="button"
                  className={classes}
                  aria-pressed={day === selected}
                  title={`${formatDay(day)}${todayWord}${words}`}
                  onClick={() => {
                    remember(day);
                    setSelected(day);
                  }}
                >
                  <span className="dash-cal-number">
                    <span className="visually-hidden">{before}</span>
                    {Number(number)}
                    <span className="visually-hidden">{`${after}${todayWord}${words}`}</span>
                  </span>
                  <span className="dash-cal-mark" aria-hidden="true">
                    {isLoaded && <DayMark day={dayPlan} today={today} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ---- The selected day ---- */}
        <div className="dash-side">
          {/* While the month loads, only empty panels: with the plan, "Plan this day" would move down, just when
              somebody presses it. */}
          {!isLoaded && !error ? (
            <Spinner label="Loading the plans…" quiet>
              <Blank rem={20.5} />
              <Blank rem={5.5} />
            </Spinner>
          ) : (
            <>
              <section className="card" aria-labelledby="day-title">
                <h2 id="day-title">
                  {dayLabel(selected, today)} <span className="task-group-date">{formatDay(selected)}</span>
                </h2>
                {isLoaded && (
                  <>
                    <p className="page-note">
                      {dayWords(plan, today)}
                      {open?.length > 0 && `, ${open.length} still open`}
                    </p>
                    {/* Today: what is still open. Another day: its whole plan. */}
                    {(open ? open.length : plan.total) > 0 && <DayPlan day={plan} today={today} items={open?.slice(0, SHOWN_OPEN)} />}
                  </>
                )}
                <div className="dash-side-actions">
                  <Button onClick={() => openEditor(selected)}>Plan this day</Button>
                  {selected === today && <Link to="/today">{hidden > 0 ? `${hidden} more on Today` : 'Open Today'}</Link>}
                </div>
              </section>

              <section className="card" aria-labelledby="upcoming-title">
                <h2 id="upcoming-title">Tasks in the next 7 days</h2>
                {!upcoming?.tasks && <p className="page-note">{upcoming ? 'They could not be loaded.' : 'Loading…'}</p>}
                {upcoming?.tasks?.length === 0 && <p className="page-note">No open tasks.</p>}
                {upcoming?.tasks?.length > 0 && (
                  <ul className="dash-upcoming">
                    {upcoming.tasks.slice(0, SHOWN_TASKS).map((task) => (
                      <li key={task.id}>
                        <strong>{dayLabel(task.scheduled_date, today)}</strong> {task.title}
                      </li>
                    ))}
                  </ul>
                )}
                {upcoming?.total > SHOWN_TASKS && <p className="page-note">And {upcoming.total - SHOWN_TASKS} more. Choose a day to see all of its tasks.</p>}
              </section>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
