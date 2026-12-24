// MapMyDay · client/src/pages/Dashboard.jsx
// The Calendar page: clock, calendar, selected-day preview, upcoming tasks.
// Steps 3.8, 5.8 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

import { useCallback, useEffect, useMemo, useState } from 'react';
import { listTasks, upcomingTasks } from '../api/tasks';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import { useAuth } from '../context/AuthContext';
import { useSchedule } from '../context/ScheduleContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import useCalendarKeys from '../hooks/useCalendarKeys';
import { addDays, dayLabel, dayParts, formatDay, monthGrid, monthRange, todayIn } from '../utils/dates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The clock, on its own so only this small piece redraws every second.
function Clock({ timeZone }) {
  const read = () =>
    new Intl.DateTimeFormat(undefined, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date());
  const [time, setTime] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setTime(read()), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone]);
  return <p className="dash-clock">{time}</p>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { openEditor } = useScheduleEditor();
  const { scheduleByDate, fetchRange } = useSchedule();

  const today = todayIn(user.timezone);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [monthTasks, setMonthTasks] = useState([]); // free tasks of the shown month
  const [upcoming, setUpcoming] = useState([]);
  const [error, setError] = useState('');

  // One load per shown month: that month's slots (into the schedule cache) and free tasks.
  const loadMonth = useCallback(async (m) => {
    setError('');
    try {
      const { start, end } = monthRange(m);
      const [, taskData] = await Promise.all([fetchRange(start, end), listTasks({ date_from: start, date_to: end })]);
      setMonthTasks(taskData.tasks);
    } catch (err) {
      setError(err.message);
    }
  }, [fetchRange]);

  const loadUpcoming = useCallback(() => upcomingTasks().then((d) => setUpcoming(d.tasks.slice(0, 3))).catch(() => {}), []);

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

  // How much is planned on each day of the shown month: slots + free tasks.
  const countByDay = useMemo(() => {
    const counts = {};
    for (const task of monthTasks) counts[task.scheduled_date] = (counts[task.scheduled_date] ?? 0) + 1;
    for (const [date, slots] of Object.entries(scheduleByDate)) {
      if (date.startsWith(month)) counts[date] = (counts[date] ?? 0) + slots.length;
    }
    return counts;
  }, [monthTasks, scheduleByDate, month]);

  // The selected day's first three things, in time order (slots first, then timed tasks).
  const preview = useMemo(() => {
    const slots = (scheduleByDate[selected] ?? []).map((s) => ({ time: s.slot_start_time, title: s.title }));
    const tasks = monthTasks
      .filter((t) => t.scheduled_date === selected)
      .map((t) => ({ time: t.scheduled_time ?? '—', title: t.title }));
    return [...slots, ...tasks].sort((a, b) => a.time.localeCompare(b.time));
  }, [scheduleByDate, monthTasks, selected]);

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
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p className="page-note">{formatDay(today)}</p>
        </div>
        <Clock timeZone={user.timezone} />
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="dash-grid">
        {/* ---- The calendar ---- */}
        <div className="card">
          <div className="dash-cal-head">
            <Button variant="secondary" aria-label="Previous month" onClick={() => setMonth(addDays(`${month}-01`, -1).slice(0, 7))}>
              <Icon name="left" />
            </Button>
            <h2 className="dash-cal-month">{monthWords}</h2>
            <Button variant="secondary" aria-label="Next month" onClick={() => setMonth(addDays(monthRange(month).end, 1).slice(0, 7))}>
              <Icon name="right" />
            </Button>
          </div>
          <p id="dash-cal-help" className="settings-hint">
            Choose a day to see what is planned. Arrow keys move between days.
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

              const planned = countByDay[day] ?? 0;
              const classes = ['dash-cal-day', day === today ? 'today' : '', day === selected ? 'selected' : ''].filter(Boolean).join(' ');
              // Read out in full: "Tuesday, 3 November (today): 2 planned". Only the number is seen;
              // the words around it are visually hidden, so what is heard contains what is seen.
              const { before, number, after } = dayParts(day);
              const todayWord = day === today ? ' (today)' : '';
              const plannedWords = planned ? `${planned} planned` : 'nothing planned';
              return (
                <button
                  key={day}
                  {...dayProps(day)}
                  type="button"
                  className={classes}
                  aria-pressed={day === selected}
                  title={`${formatDay(day)}${todayWord}: ${plannedWords}`}
                  onClick={() => {
                    remember(day);
                    setSelected(day);
                  }}
                >
                  <span>
                    <span className="visually-hidden">{before}</span>
                    {Number(number)}
                    <span className="visually-hidden">{`${after}${todayWord}: ${plannedWords}`}</span>
                  </span>
                  {/* The dot says "something is planned here" to the eye; the words above say it aloud. */}
                  {planned > 0 && <span className="dash-cal-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ---- The selected day ---- */}
        <div className="card dash-side">
          <h2>
            {dayLabel(selected, today)} <span className="task-group-date">{formatDay(selected)}</span>
          </h2>
          <p className="page-note">
            {countByDay[selected] ? `${countByDay[selected]} planned` : 'Nothing planned yet'}
          </p>
          {preview.length > 0 && (
            <ul className="dash-preview">
              {preview.slice(0, 3).map((x, i) => (
                <li key={i}>
                  <span className="task-time">{x.time}</span> {x.title}
                </li>
              ))}
            </ul>
          )}
          <div className="dash-side-actions">
            <Button onClick={() => openEditor(selected)}>Plan this day</Button>
            <Button variant="secondary" onClick={() => openEditor(addDays(today, 1))}>
              Plan tomorrow
            </Button>
          </div>

          <h2 className="dash-upcoming-title">Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="page-note">Nothing in the next 7 days.</p>
          ) : (
            <ul className="dash-preview">
              {upcoming.map((task) => (
                <li key={task.id}>
                  <strong>{dayLabel(task.scheduled_date, today)}</strong> {task.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
