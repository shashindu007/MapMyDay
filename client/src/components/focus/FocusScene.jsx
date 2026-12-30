// MapMyDay · client/src/components/focus/FocusScene.jsx
// The focus timer on the whole screen (/focus): one leg of the course, with a runner on it. Then the end, and a break.
// UI-11 · docs/design/UI-11-focus-scene.md

import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFocus } from '../../context/FocusContext';
import { legAcross, legX, routeBends } from '../../utils/course';
import { countWords, wallTime } from '../../utils/dates';
import { BREAK_MINUTES, focusMilestone, formatClock, toMinutes } from '../../utils/focusTimer';
import Button from '../common/Button';
import Checkpoint from '../course/Checkpoint';
import Contours from '../course/Contours';
import SaveLine from './SaveLine';
import '../../styles/course.css';

// The way from the start to the checkpoint. part: how much of it is done, 0 to 1. Decoration: the
// time and the progress bar say the same in words and numbers.
function Leg({ seed, part, arrived }) {
  const [from, to] = useMemo(() => routeBends(2, seed), [seed]);
  const d = legAcross(from, to);
  return (
    <div className="scene-route" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path className="leg-ahead" d={d} />
      </svg>
      <svg className="scene-walked" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ clipPath: `inset(-1rem ${(1 - part) * 100}% -1rem 0)` }}>
        <path className="leg-behind" d={d} />
      </svg>
      <svg className="scene-start" style={{ top: `${from}%` }} viewBox="0 0 48 48">
        <path d="M24 7l18 31H6z" />
      </svg>
      <span className="scene-goal" style={{ top: `${to}%` }}>
        <Checkpoint state={arrived ? 'done' : 'now'} number={1} fresh={arrived} />
      </span>
      {/* The feet are on the line. */}
      <svg className="scene-runner" style={{ left: `${part * 100}%`, top: `${legX(from, to, part)}%` }} viewBox="0 0 32 40">
        <circle cx="20" cy="6" r="4.5" />
        <path d="M18 13l-4 11 7 5-2 10M14 24l-4 7-8 1M17 14l-8 2-3 6M18 14l5 6 6-1" />
      </svg>
    </div>
  );
}

// What a screen reader is told, besides the heading. Every sentence stays true until the next one,
// so it is read once and not again every second.
const spokenWords = (timer, milestone) => {
  if (timer.status === 'paused') return 'Paused.';
  if (milestone === 'end') return timer.endReason === 'time_up' ? 'Time is up.' : 'Session finished.';
  if (milestone === 'half') return 'Half of the time is over.';
  return `The timer is running: ${countWords(toMinutes(timer.durationMs), 'minute')}.`;
};

const doneTitle = (timer, minutes) => {
  if (timer.mode === 'break') return 'Your break is over';
  return minutes < 1 ? `Less than a minute on ${timer.title}` : `${countWords(minutes, 'minute')} on ${timer.title}`;
};

// A page and not a dialog: the Back button leaves it, a refresh stays on it, and messages stay visible.
// Leaving never stops the timer: it lives in FocusProvider, above the routes.
export default function FocusScene() {
  const { user } = useAuth();
  const { timer, status, elapsedMs, remainingMs, start, pause, resume, finish, reset, saveStatus, retrySave } = useFocus();
  const navigate = useNavigate();
  const inApp = Boolean(useLocation().state?.inApp); // opened from a page of the app, so there is a page to go back to
  const titleRef = useRef(null);

  const idle = status === 'idle';
  const done = status === 'done';
  const isBreak = timer.mode === 'break';

  const leave = () => {
    if (done) reset(); // nothing runs any more; without a timer this page sends the user to Today
    else if (inApp) navigate(-1);
    else navigate('/today', { replace: true });
  };

  // Escape leaves, as it does in every full-screen view. The ref: always the leave() of the last
  // drawing, without a new listener every second.
  const leaveRef = useRef(leave);
  useEffect(() => {
    leaveRef.current = leave;
  });
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) leaveRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // At the end, and when a break starts, the button that had the focus is gone. Go to the heading,
  // which says what happened. (When the page opens, RouteFocus does this.)
  const view = `${isBreak}-${done}`;
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    if (document.activeElement === document.body) titleRef.current?.focus();
  }, [view]);

  // A screen reader only reads what CHANGES in a live region, so the first words come after the first drawing.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  if (idle) return <Navigate to="/today" replace />;

  const minutes = toMinutes(elapsedMs);
  const share = Math.min(1, elapsedMs / timer.durationMs);
  const percent = Math.round(share * 100);
  // The checkpoint is reached when the work counts as done. A session under a minute changes nothing.
  const arrived = done && !isBreak && !['short', 'rejected'].includes(saveStatus.state);
  const seed = wallTime(user.timezone, new Date(timer.startedAt)).slice(0, 10); // the same terrain as Today

  let kicker = isBreak ? 'Break' : 'Focus';
  if (status === 'paused') kicker = 'Paused';
  if (done) kicker = timer.endReason === 'time_up' ? 'Time is up' : 'Session finished';

  return (
    <main id="main" className={`scene is-${status} ${isBreak ? 'is-break' : ''}`} tabIndex={-1}>
      <Contours seed={seed} />
      <div className="scene-body">
        <p className="scene-kicker">{kicker}</p>
        <h1 ref={titleRef} className="scene-title" tabIndex={-1}>
          {done ? doneTitle(timer, minutes) : isBreak ? 'Stand up and look far away' : timer.title}
        </h1>
        {timer.goal && !done && <p className="scene-goal-text">Goal: {timer.goal}</p>}

        {!done && (
          <>
            {/* role="timer": a screen reader knows this is a clock and does NOT read every second out loud. */}
            <p className="scene-clock" role="timer" aria-label={`${formatClock(remainingMs)} left`}>
              {formatClock(remainingMs)}
            </p>
            {/* Seen in a break and with reduced motion, where there is no runner. A screen reader always has it. */}
            <div className="progress scene-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={isBreak ? 'Break progress' : 'Focus progress'}>
              <div className="progress-fill" style={{ width: `${percent}%` }} />
            </div>
          </>
        )}

        {!isBreak && <Leg seed={seed} part={arrived ? 1 : share} arrived={arrived} />}

        {done && !isBreak && <SaveLine saveStatus={saveStatus} mode={timer.mode} onRetry={retrySave} />}

        {/* The keys: without them React would turn "Finish now" into "Take a break" and leave the focus on it,
            so pressing Enter twice would start a break. */}
        {done ? (
          <div key="done" className="scene-actions">
            <Button onClick={reset}>Back to Today</Button>
            {!isBreak && (
              <Button variant="secondary" onClick={() => start({ mode: 'break', title: 'Break', minutes: BREAK_MINUTES })}>
                Take a break ({BREAK_MINUTES} minutes)
              </Button>
            )}
          </div>
        ) : (
          <div key={isBreak ? 'break' : 'focus'} className="scene-actions">
            <Button onClick={status === 'paused' ? resume : pause}>{status === 'paused' ? 'Resume' : 'Pause'}</Button>
            <Button variant="secondary" onClick={isBreak ? reset : finish}>
              {isBreak ? 'End the break' : 'Finish now'}
            </Button>
            <Button variant="quiet" onClick={leave}>
              Leave this screen
            </Button>
          </div>
        )}
        {!done && <p className="scene-note">The timer goes on when you leave.</p>}
      </div>

      <p className="visually-hidden" aria-live="polite">
        {ready && spokenWords(timer, focusMilestone(timer, elapsedMs))}
      </p>
    </main>
  );
}
