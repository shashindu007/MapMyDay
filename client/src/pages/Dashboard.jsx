// MapMyDay · client/src/pages/Dashboard.jsx
// Clock, calendar, selected-day preview, upcoming tasks.
// Step 3.8 · Week 3 · docs/FILE-STRUCTURE.md

import { useCallback, useEffect, useMemo, useState } from 'react';
import { listTasks, upcomingTasks } from '../api/tasks';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useSchedule } from '../context/ScheduleContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import { addDays, dayLabel, formatDay, monthRange, todayIn } from '../utils/dates';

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

// All days shown in the month grid: from the Sunday before day 1 to the Saturday after the end.
const gridDays = (month) => {
  const { start, end } = monthRange(month);
  const lead = new Date(`${start}T00:00:00Z`).getUTCDay();
  const days = [];
  for (let d = addDays(start, -lead); days.length < 42; d = addDays(d, 1)) {
    days.push(d);
    if (d >= end && days.length % 7 === 0) break;
  }
  return { start, end, days };
};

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

  const { days } = gridDays(month);
  const monthWords = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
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
              ‹
            </Button>
            <h2 className="dash-cal-month">{monthWords}</h2>
            <Button variant="secondary" aria-label="Next month" onClick={() => setMonth(addDays(monthRange(month).end, 1).slice(0, 7))}>
              ›
            </Button>
          </div>
          <div className="dash-cal" role="grid" aria-label={monthWords}>
            {WEEKDAYS.map((w) => (
              <span key={w} className="dash-cal-weekday" aria-hidden="true">
                {w}
              </span>
            ))}
            {days.map((day) => {
              const inMonth = day.startsWith(month);
              const classes = [
                'dash-cal-day',
                inMonth ? '' : 'outside',
                day === today ? 'today' : '',
                day === selected ? 'selected' : '',
              ].filter(Boolean).join(' ');
              return (
                <button key={day} type="button" className={classes} aria-pressed={day === selected} onClick={() => setSelected(day)}>
                  <span>{Number(day.slice(8))}</span>
                  {/* The dot says "something is planned here". The count is in the preview. */}
                  {countByDay[day] > 0 && <span className="dash-cal-dot" aria-hidden="true" />}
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
            <Button onClick={() => openEditor(selected)}>Edit Schedule</Button>
            <Button variant="secondary" onClick={() => openEditor(addDays(today, 1))}>
              Schedule Tomorrow
            </Button>
          </div>

          <h2 className="dash-upcoming-title">Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="page-note">Nothing in the next 7 days.</p>
          ) : (
            <ul className="dash-preview">
              {upcoming.map((task) => (
                <li key={task.id}>
                  <span className="task-time">{dayLabel(task.scheduled_date, today)}</span> {task.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
