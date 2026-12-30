// MapMyDay · client/src/pages/Today.jsx
// The day as a course: what is on now, today's card, the route, any time, focus and spending.
// Steps 3.7, 4.1, 5.3, UI-05, UI-11, UI-12, UI-15, UI-16 · Weeks 3, 4, 5 · docs/design/UI-05-today-as-a-course.md

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getTodaySpend } from '../api/wallet';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import Checkpoint from '../components/course/Checkpoint';
import CourseMap from '../components/course/CourseMap';
import PunchCard from '../components/course/PunchCard';
import StreakLine from '../components/course/StreakLine';
import FocusPanel from '../components/focus/FocusPanel';
import { useAuth } from '../context/AuthContext';
import { useFocus } from '../context/FocusContext';
import { useScheduleEditor } from '../context/ScheduleEditorContext';
import { useToast } from '../context/ToastContext';
import useStreak from '../hooks/useStreak';
import useTodayItems from '../hooks/useTodayItems';
import { buildCourse, minutesLeft, minutesUntil } from '../utils/course';
import { countWords, formatDay, formatMinutes } from '../utils/dates';
import { minutesToTime } from '../utils/dayItems';
import { slotOffer } from '../utils/focusTimer';
import { DEFAULT_CURRENCY, formatMoney } from '../utils/money';
import '../styles/course.css';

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
    <section className="card spend-line" aria-labelledby="spend-title">
      <h2 id="spend-title" className="panel-title">
        Spent today
      </h2>
      <p className="spend-sum">{formatMoney(spend.spent_cents, user.currency ?? DEFAULT_CURRENCY)}</p>
      <p className="page-note">
        {spend.count === 0 ? 'No expenses yet.' : `${countWords(spend.count, 'expense')}.`} <Link to="/wallet">Open the Wallet</Link>
      </p>
    </section>
  );
}

const timeWords = (item) => {
  if (item.startMinutes === null) return 'Any time';
  if (item.endMinutes === null) return minutesToTime(item.startMinutes);
  return `${minutesToTime(item.startMinutes)}–${minutesToTime(item.endMinutes)}`;
};

const greeting = (nowMinutes) => {
  if (nowMinutes < 12 * 60) return 'Good morning';
  if (nowMinutes < 18 * 60) return 'Good afternoon';
  return 'Good evening';
};

// Each item's heading has this id, so the focus can go back to it after its button is gone.
const headingId = (item) => `item-${item.key}`;

// The buttons of one item. actions: [[label, action, variant], ...]. While one runs, all are off,
// so a double click cannot send it twice.
function ItemActions({ item, actions, children }) {
  const [busy, setBusy] = useState(false);
  const run = (action) => async () => {
    setBusy(true);
    try {
      await action(item);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="task-actions">
      {actions.map(([label, action, variant]) => (
        <Button key={label} variant={variant} disabled={busy} onClick={run(action)}>
          {/* The name of the item is read aloud: "Complete" alone, eight times, would not say which. */}
          {label}
          <span className="visually-hidden">: {item.title}</span>
        </Button>
      ))}
      {children}
    </div>
  );
}

// One press to focus on the slot that is on now, for the time on the button. Its own component: it
// reads the timer, which changes every second, so only this button draws again.
function FocusOnThis({ item, nowMinutes }) {
  const { status, start } = useFocus();
  const navigate = useNavigate();
  // Not while a timer runs. A finished one is no reason to hide the button: it is already saved.
  if (status === 'running' || status === 'paused' || item.kind !== 'slot') return null;
  const { minutes, left, extended } = slotOffer(item, nowMinutes);
  const focus = () => {
    start({ mode: 'bound', slotId: item.id, title: item.title, category: item.category, goal: '', minutes });
    navigate('/focus', { state: { inApp: true } });
  };
  return (
    <>
      <Button variant="secondary" onClick={focus}>
        <Icon name="focus" /> Focus on this ({formatMinutes(minutes)})
      </Button>
      {extended && (
        <p className="page-note now-why">
          Only {countWords(left, 'minute')} left here, so focus takes {minutes}.
        </p>
      )}
    </>
  );
}

// The one thing to look at first: what is on now, or what comes next, or that the day is done.
function NowPanel({ current, next, reviewCount, openAnytime, nowMinutes, actions }) {
  if (current) {
    const length = current.endMinutes - current.startMinutes;
    const percent = Math.min(100, Math.round(((nowMinutes - current.startMinutes) / length) * 100));
    return (
      <section className="now-panel is-now" aria-labelledby="now-title">
        <h2 id="now-title" className="panel-title">
          Now
        </h2>
        <p className="now-what">{current.title}</p>
        <p className="now-when">
          <span className="task-time">{timeWords(current)}</span>
          <strong>{formatMinutes(minutesLeft(current, nowMinutes))} left</strong>
        </p>
        <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`Time gone in ${current.title}`}>
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
        <ItemActions key={current.key} item={current} actions={[actions.complete, actions.didnt]}>
          <FocusOnThis item={current} nowMinutes={nowMinutes} />
        </ItemActions>
      </section>
    );
  }
  if (next) {
    return (
      <section className="now-panel" aria-labelledby="now-title">
        <h2 id="now-title" className="panel-title">
          Next
        </h2>
        <p className="now-what">{next.title}</p>
        <p className="now-when">
          <span className="task-time">{timeWords(next)}</span>
          <strong>in {formatMinutes(minutesUntil(next, nowMinutes))}</strong>
        </p>
        <p className="page-note">Until then the time is yours.</p>
      </section>
    );
  }
  const open = reviewCount + openAnytime;
  return (
    <section className="now-panel" aria-labelledby="now-title">
      <h2 id="now-title" className="panel-title">
        {open > 0 ? 'Nothing more at a set time' : 'Finished'}
      </h2>
      <p className="now-what">{open > 0 ? `${countWords(open, 'item')} still open` : 'That is everything for today'}</p>
      <p className="page-note">{open > 0 ? 'Finish them below, or leave them.' : 'See how the week went, or plan tomorrow.'}</p>
      {open === 0 && (
        <p className="now-links">
          <Link to="/week">Open Week</Link>
        </p>
      )}
    </section>
  );
}

const STATE_WORDS = { done: 'Done', now: 'Now', review: 'Did you finish this?' };

export default function Today() {
  const { user } = useAuth();
  const { openEditor } = useScheduleEditor();
  const { pushToast } = useToast();
  const { today, nowMinutes, loading, isLoaded, error, refresh, buckets, summary, setStatus } = useTodayItems();
  const { stops, anytime } = useMemo(() => buildCourse(buckets), [buckets]);
  // Today's numbers come from this page and not from the server, so the streak follows every press.
  const course = useStreak(today, { total: summary.total, completed: summary.done });
  const [freshKey, setFreshKey] = useState(null); // the item finished a moment ago: its punch is played

  // Every button goes through here, so a failure always becomes a toast and nothing crashes.
  const change = async (item, status, toast) => {
    try {
      await setStatus(item, status);
      setFreshKey(status === 'completed' ? item.key : null);
      pushToast(...toast);
      // The button that was pressed is often gone now. Keep a keyboard user at the same item.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) document.getElementById(headingId(item))?.focus({ preventScroll: true });
      });
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };
  const act = (status, word, tone) => (item) =>
    change(item, status, [`${word}: ${item.title}`, tone, { label: 'Undo', onClick: () => change(item, item.status, [`Undone: ${item.title}`]) }]);
  const reopen = ['Reopen', (item) => change(item, 'pending', [`Reopened: ${item.title}`]), 'quiet'];
  const complete = act('completed', 'Completed', 'success');
  const didnt = ["Didn't do it", act('missed', 'Marked as missed', 'info'), 'quiet'];

  const head = (
    <div className="page-head">
      <div>
        <h1>Today</h1>
        <p className="page-note">
          {greeting(nowMinutes)}, {user.name}. It is {formatDay(today)}.
        </p>
      </div>
    </div>
  );

  const problem = error && <LoadError what="Your day" error={error} isOld={isLoaded} onRetry={refresh} />;

  if (!isLoaded) {
    return (
      <section className="page">
        {head}
        {!loading && problem}
        {loading && (
          <Spinner label="Loading your day…">
            <div className="today-top">
              <Blank rem={17.5} />
              <Blank rem={17.5} />
            </div>
            <div className="today-grid">
              <Blank rem={40} />
              <Blank rem={24} />
            </div>
          </Spinner>
        )}
      </section>
    );
  }

  const current = buckets.current.find((item) => item.endMinutes !== null) ?? null;
  // The focus timer can be tied to a schedule slot that is happening right now (not a free task).
  const currentSlot = buckets.current.find((item) => item.kind === 'slot') ?? null;
  const reviewCount = buckets.needsReview.length;
  const openAnytime = buckets.anytime.length;

  // Which buttons an item has. The item in the Now panel has its buttons there, not twice.
  const actionsFor = (state, item) => {
    if (item === current) return [];
    if (state === 'done' || state === 'missed') return [reopen];
    if (state === 'later') return [['Complete', complete, 'quiet']];
    return [['Complete', complete, 'secondary'], didnt];
  };

  // The words of one item, the same on the route and in the Any time list.
  const renderItem = ({ item, state }) => {
    const actions = actionsFor(state, item);
    const missedWord = item.status === 'skipped' ? 'Skipped' : 'Missed';
    const word = state === 'missed' ? missedWord : STATE_WORDS[state];
    return (
      <div className="item">
        <div className="task-body">
          {(item.startMinutes !== null || word) && (
            <p className="item-when">
              {item.startMinutes !== null && <span className="task-time">{timeWords(item)}</span>}
              {word && <span className={`item-state is-${state}`}>{word}</span>}
            </p>
          )}
          <h3 id={headingId(item)} className="item-title" tabIndex={-1}>
            {item.title}
          </h3>
          {(item.category || item.fromRoutine) && (
            <p className="item-tags">{[item.category, item.fromRoutine && 'Routine'].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        {actions.length > 0 && <ItemActions key={state} item={item} actions={actions} />}
      </div>
    );
  };

  const planToday = () => openEditor(today);

  return (
    <section className="page">
      {head}
      {problem}

      {summary.total === 0 ? (
        <EmptyState seed={today} title="No route for today yet" text="Add what you want to do and when. Each one becomes a checkpoint on today's map.">
          <Button onClick={planToday}>
            <Icon name="plus" /> Plan today
          </Button>
        </EmptyState>
      ) : (
        <div className="today-top">
          <NowPanel
            current={current}
            next={buckets.upcoming[0]}
            reviewCount={reviewCount}
            openAnytime={openAnytime}
            nowMinutes={nowMinutes}
            actions={{ complete: ['Complete', complete, 'primary'], didnt: ["Didn't do it", didnt[1], 'quiet'] }}
          />
          <PunchCard stops={[...stops, ...anytime]} done={summary.done} freshKey={freshKey} date={today}>
            {course !== null && (
              <StreakLine streak={course?.streak}>
                <Link to="/week">Stamp book</Link>
              </StreakLine>
            )}
          </PunchCard>
        </div>
      )}

      <div className={summary.total === 0 ? 'today-grid is-empty' : 'today-grid'}>
        {summary.total > 0 && (
          <section className="course-panel" aria-labelledby="course-title">
            <div className="course-head">
              <h2 id="course-title">Your route</h2>
              {reviewCount > 0 && <p className="course-review">{countWords(reviewCount, 'item')} to answer</p>}
              <Button variant="quiet" onClick={planToday}>
                Plan today
              </Button>
            </div>
            {stops.length > 0 ? (
              <CourseMap stops={stops} seed={today} nowMinutes={nowMinutes} freshKey={freshKey} renderStop={renderItem} />
            ) : (
              <p className="page-note course-none">Nothing has a time yet. Add a time to see it on the route.</p>
            )}
          </section>
        )}

        <div className="today-side">
          {anytime.length > 0 && (
            <section className="card" aria-labelledby="anytime-title">
              <h2 id="anytime-title" className="panel-title">
                Any time
              </h2>
              <ul className="anytime-list">
                {anytime.map((stop, i) => (
                  <li key={stop.item.key}>
                    <Checkpoint state={stop.state} number={stops.length + i + 1} fresh={stop.item.key === freshKey} />
                    {renderItem(stop)}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {/* A day with a plan has it on the card. */}
          {summary.total === 0 && course !== null && (
            <section className="card streak-card" aria-label="Your streak">
              <StreakLine streak={course?.streak}>
                <Link to="/week">Stamp book</Link>
              </StreakLine>
            </section>
          )}
          {/* Always here, even on an empty day: free ("ad-hoc") focus needs no plan. */}
          <FocusPanel currentSlot={currentSlot} nowMinutes={nowMinutes} />
          <TodaySpend />
        </div>
      </div>
    </section>
  );
}
