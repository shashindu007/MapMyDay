// MapMyDay · client/src/pages/Today.jsx
// Happening Now, Needs Review, Up next, Done today. Plus the focus panel and today's spending.
// Steps 3.7, 4.1, 5.3 · Weeks 3, 4, 5 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTodaySpend } from '../api/wallet';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import FocusPanel from '../components/focus/FocusPanel';
import { useAuth } from '../context/AuthContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import { useToast } from '../context/ToastContext';
import useTodayItems from '../hooks/useTodayItems';
import { formatDay } from '../utils/dates';
import { minutesToTime } from '../utils/dayItems';
import { DEFAULT_CURRENCY, formatMoney } from '../utils/money';

// 'HH:MM' in minutes, back as '09:30'; null means "no time".
// "Spent today: LKR 650.00 in 2 expenses" (feature 2.5: "a short summary of the day and today's
// spending"). The server adds it up for the user's own today (GET /api/wallet/today), so this page
// does not have to load the whole month. Asked again when the tab comes back, like the day itself.
function TodaySpend() {
  const { user } = useAuth();
  const [spend, setSpend] = useState(null); // null until the first answer; it stays hidden if that fails

  useEffect(() => {
    let active = true;
    const load = () =>
      getTodaySpend()
        .then((data) => active && setSpend(data))
        .catch(() => {}); // only a summary line: no error message for it
    load();
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!spend) return null;
  return (
    <p className="card today-spend">
      {spend.count === 0 ? (
        'Nothing spent today.'
      ) : (
        <>
          Spent today: <strong>{formatMoney(spend.spent_cents, user.currency ?? DEFAULT_CURRENCY)}</strong> in {spend.count}{' '}
          {spend.count === 1 ? 'expense' : 'expenses'}.
        </>
      )}{' '}
      <Link to="/wallet">Open the Wallet</Link>
    </p>
  );
}

const timeWords = (item) => {
  if (item.startMinutes === null) return 'Any time';
  if (item.endMinutes === null) return minutesToTime(item.startMinutes);
  return `${minutesToTime(item.startMinutes)}–${minutesToTime(item.endMinutes)}`;
};

// One item on the Today page. Which buttons it shows depends on its section.
function DayItemCard({ item, nowMinutes, actions }) {
  const [busy, setBusy] = useState(false);
  const run = (action) => async () => {
    setBusy(true);
    try {
      await action(item);
    } finally {
      setBusy(false);
    }
  };

  // For "Happening Now": how far into the slot are we?
  const running = item.startMinutes !== null && item.endMinutes !== null && item.startMinutes <= nowMinutes && nowMinutes < item.endMinutes;
  const progress = running ? Math.round(((nowMinutes - item.startMinutes) / (item.endMinutes - item.startMinutes)) * 100) : null;

  return (
    <li className={item.status === 'completed' ? 'task-card done' : 'task-card'}>
      <div className="task-body">
        <h3 className="task-title">{item.title}</h3>
        <p className="task-meta">
          <span className="task-time">{timeWords(item)}</span>
          {item.category && <span className="badge">{item.category}</span>}
          {item.fromRoutine && <span className="badge">Routine</span>}
          {(item.status === 'missed' || item.status === 'skipped' || item.status === 'cancelled') && (
            <span className="badge badge-missed">{item.status === 'skipped' ? 'Skipped' : 'Missed'}</span>
          )}
        </p>
        {progress !== null && (
          <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${item.title} progress`}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
      <div className="task-actions">
        {actions.map(([label, action, variant]) => (
          <Button key={label} variant={variant ?? 'secondary'} disabled={busy} onClick={run(action)}>
            {label}
          </Button>
        ))}
      </div>
    </li>
  );
}

function Section({ title, note, items, nowMinutes, actions }) {
  if (items.length === 0) return null;
  return (
    <section className="task-group">
      <h2 className="task-group-title">
        {title} <span className="task-group-date">{note}</span>
      </h2>
      <ul className="task-list">
        {items.map((item) => (
          <DayItemCard key={item.key} item={item} nowMinutes={nowMinutes} actions={actions} />
        ))}
      </ul>
    </section>
  );
}

export default function Today() {
  const { openEditor } = useScheduleEditor();
  const { pushToast } = useToast();
  const { today, nowMinutes, loading, error, refresh, buckets, summary, setStatus } = useTodayItems();

  // Every button goes through here, so a failure always becomes a toast and nothing crashes.
  const act = (status, word) => async (item) => {
    try {
      await setStatus(item, status);
      pushToast(`${word}: ${item.title}`, status === 'completed' ? 'success' : 'info');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };
  const complete = ['Complete', act('completed', 'Completed'), 'primary'];
  const didntDoIt = ["Didn't do it", act('missed', 'Marked as missed')];
  const reopen = ['Reopen', act('pending', 'Reopened')];

  if (loading) return <Spinner label="Loading your day…" />;

  if (error) {
    return (
      <section className="page">
        <h1>Today</h1>
        <div className="card tasks-empty">
          <p className="form-error" role="alert">
            {error}
          </p>
          <Button variant="secondary" onClick={refresh}>
            Try again
          </Button>
        </div>
      </section>
    );
  }

  const doneItems = [...buckets.completed, ...buckets.incomplete];
  const empty = summary.total === 0;
  // The focus timer can be tied to a schedule slot that is happening right now (not a free task).
  const currentSlot = buckets.current.find((item) => item.kind === 'slot') ?? null;

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>Today</h1>
          <p className="page-note">{formatDay(today)}</p>
        </div>
        <Button onClick={() => openEditor(today)}>Plan today</Button>
      </div>

      {empty ? (
        <div className="card tasks-empty">
          <p>Nothing planned today. Press "Plan today" to lay out your day in time slots.</p>
        </div>
      ) : (
        // aria-live: a screen reader hears "4 of 8 done" change without hunting for it.
        <div className="card today-summary" aria-live="polite">
          <p className="today-summary-line">
            <strong>
              {summary.done} of {summary.total} done
            </strong>
            {summary.nextAt && <span className="task-group-date"> · Next at {summary.nextAt}</span>}
          </p>
          <div className="progress" role="progressbar" aria-valuenow={summary.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Day progress">
            <div className="progress-fill" style={{ width: `${summary.percent}%` }} />
          </div>
        </div>
      )}

      <TodaySpend />

      {/* Always here, even on an empty day: free ("ad-hoc") focus needs no plan. */}
      <FocusPanel currentSlot={currentSlot} nowMinutes={nowMinutes} />

      {!empty && (
        <>
          <Section title="Happening Now" note="the clock is inside this slot" items={buckets.current} nowMinutes={nowMinutes} actions={[complete, didntDoIt]} />
          <Section title="Needs Review" note="the time passed and you did not answer" items={buckets.needsReview} nowMinutes={nowMinutes} actions={[complete, didntDoIt]} />
          <Section title="Up next" note="later today" items={buckets.upcoming} nowMinutes={nowMinutes} actions={[complete]} />
          <Section title="Any time" note="no fixed time" items={buckets.anytime} nowMinutes={nowMinutes} actions={[complete]} />

          {doneItems.length > 0 && (
            <details className="today-done">
              <summary className="task-group-title">
                Done today <span className="task-group-date">{buckets.completed.length} completed · {buckets.incomplete.length} missed</span>
              </summary>
              <ul className="task-list">
                {doneItems.map((item) => (
                  <DayItemCard key={item.key} item={item} nowMinutes={nowMinutes} actions={[reopen]} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
