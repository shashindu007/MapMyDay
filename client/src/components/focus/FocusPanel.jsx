// MapMyDay · client/src/components/focus/FocusPanel.jsx
// Timer controls: duration, start, pause, resume, finish. Shows if a finished session is saved.
// Steps 4.1, 4.2, UI-05 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useId, useState } from 'react';
import { listCategories } from '../../api/categories';
import { useFocus } from '../../context/FocusContext';
import { MAX_MINUTES, MIN_MINUTES, PRESET_MINUTES, formatClock, slotMinutes, toMinutes } from '../../utils/focusTimer';
import Button from '../common/Button';
import ConfirmDialog from '../common/ConfirmDialog';
import Input from '../common/Input';

const DEFAULT_MINUTES = 25;

// The form shown when no timer is running. currentSlot: the schedule slot happening right now
// (or null). With one, the user can focus on it ("bound"); otherwise the work is free ("ad-hoc").
function FocusSetup({ currentSlot, nowMinutes, onStart }) {
  const categoryListId = useId();
  const minutesLeftInSlot = currentSlot ? slotMinutes(currentSlot, nowMinutes) : null;
  const [categories, setCategories] = useState([]);
  const [mode, setMode] = useState(currentSlot ? 'bound' : 'adhoc');
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(String(minutesLeftInSlot ?? DEFAULT_MINUTES));
  const [category, setCategory] = useState('');
  const [goal, setGoal] = useState('');
  const [error, setError] = useState('');

  // The slot can end while the form is open. Then "this slot" is gone, so fall back to free work.
  const bound = mode === 'bound' && currentSlot !== null;

  // The user's task categories, offered as suggestions. The form still works if this fails.
  useEffect(() => {
    let active = true;
    listCategories('task')
      .then((data) => {
        if (active) setCategories(data.categories);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const whole = Number(minutes);
    if (!Number.isInteger(whole) || whole < MIN_MINUTES || whole > MAX_MINUTES) {
      setError(`Choose a whole number of minutes from ${MIN_MINUTES} to ${MAX_MINUTES}.`);
      return;
    }
    if (!bound && !title.trim()) {
      setError('Say what you will work on.');
      return;
    }
    setError('');
    onStart({
      mode: bound ? 'bound' : 'adhoc',
      slotId: bound ? currentSlot.id : null,
      title: bound ? currentSlot.title : title,
      category: category || (bound ? currentSlot.category : ''),
      goal,
      minutes: whole,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {currentSlot && (
        <fieldset className="focus-modes">
          <legend className="field-label">Focus on</legend>
          <label className={bound ? 'day-pick on' : 'day-pick'}>
            <input
              type="radio"
              name="focus-mode"
              checked={bound}
              onChange={() => {
                setMode('bound');
                setMinutes(String(minutesLeftInSlot));
              }}
            />
            Now: {currentSlot.title}
          </label>
          <label className={bound ? 'day-pick' : 'day-pick on'}>
            <input type="radio" name="focus-mode" checked={!bound} onChange={() => setMode('adhoc')} />
            Something else
          </label>
        </fieldset>
      )}

      <div className="focus-form">
        {!bound && (
          <Input
            label="What will you work on?"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
        {/* Quick choices. They only fill in the Minutes box beside them. */}
        <div className="focus-length">
          <Input
            label="Minutes"
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            step={1}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
          <div className="focus-presets" role="group" aria-label="Quick durations">
            {PRESET_MINUTES.map((preset) => (
              <button
                key={preset}
                type="button"
                className={Number(minutes) === preset ? 'day-pick on' : 'day-pick'}
                aria-pressed={Number(minutes) === preset}
                aria-label={`${preset} minutes`}
                onClick={() => setMinutes(String(preset))}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Not needed to start, so folded away. */}
        <details className="focus-more">
          <summary>Add a category or a goal</summary>
          <Input
            label="Category (optional)"
            list={categoryListId}
            value={category}
            maxLength={50}
            placeholder={bound ? currentSlot.category : ''}
            onChange={(e) => setCategory(e.target.value)}
          />
          <datalist id={categoryListId}>
            {categories.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          <Input
            label="Goal (optional)"
            value={goal}
            maxLength={200}
            placeholder="What should be finished when the time is up?"
            onChange={(e) => setGoal(e.target.value)}
          />
        </details>
      </div>

      <div className="task-form-foot">
        <Button type="submit">Start focus</Button>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

// Step 4.2: one line under a finished session that says where it is.
function SaveLine({ saveStatus, mode, onRetry }) {
  const { state, message } = saveStatus;
  if (state === 'short') return <p className="page-note">Shorter than a minute, so it was not saved.</p>;
  if (state === 'waiting') return <p className="page-note">Saving…</p>;
  if (state === 'rejected') {
    return (
      <p className="form-error" role="alert">
        Not saved: {message}
      </p>
    );
  }
  if (state === 'offline') {
    return (
      <div className="focus-save-line">
        <p className="page-note">Not saved yet: the server cannot be reached. It is kept on this device and sent by itself when you are back online.</p>
        <Button variant="secondary" onClick={onRetry}>
          Try now
        </Button>
      </div>
    );
  }
  return (
    <p className="focus-saved">
      <span className="badge badge-completed">Saved</span>{' '}
      {mode === 'bound' ? 'The slot is marked as done.' : 'Added to today as a done task.'}
    </p>
  );
}

// The whole panel on the Today page. What it shows depends only on the timer's status.
export default function FocusPanel({ currentSlot = null, nowMinutes }) {
  const { timer, status, elapsedMs, remainingMs, start, pause, resume, finish, reset, saveStatus, retrySave } = useFocus();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const headingId = useId();

  const percent = status === 'idle' ? 0 : Math.round((elapsedMs / timer.durationMs) * 100);

  return (
    <section className={`card focus-panel is-${status}`} aria-labelledby={headingId}>
      <h2 id={headingId} className="panel-title">
        Focus
      </h2>

      {status === 'idle' && <FocusSetup currentSlot={currentSlot} nowMinutes={nowMinutes} onStart={start} />}

      {(status === 'running' || status === 'paused') && (
        <>
          <p className="focus-title">
            <strong>{timer.title}</strong>
            {timer.category && <span className="badge">{timer.category}</span>}
            {status === 'paused' && <span className="badge badge-high">Paused</span>}
          </p>
          {timer.goal && <p className="page-note">Goal: {timer.goal}</p>}

          {/* role="timer": a screen reader knows this is a clock and does NOT read every second out loud. */}
          <p className="focus-clock" role="timer" aria-label={`${formatClock(remainingMs)} left`}>
            {formatClock(remainingMs)}
          </p>
          <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Focus progress">
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>

          <div className="task-form-foot">
            {status === 'running' ? (
              <Button onClick={pause}>Pause</Button>
            ) : (
              <Button onClick={resume}>Resume</Button>
            )}
            <Button variant="secondary" onClick={finish}>
              Finish now
            </Button>
            <Button variant="quiet" onClick={() => setConfirmDiscard(true)}>
              Discard
            </Button>
          </div>
        </>
      )}

      {status === 'done' && (
        <div aria-live="polite">
          <p className="focus-title">
            <strong>{timer.endReason === 'time_up' ? 'Time is up!' : 'Session finished.'}</strong>
          </p>
          <p>
            You focused {toMinutes(elapsedMs)} of {toMinutes(timer.durationMs)} minutes on <strong>{timer.title}</strong>.
          </p>
          <SaveLine saveStatus={saveStatus} mode={timer.mode} onRetry={retrySave} />
          <div className="task-form-foot">
            <Button onClick={reset}>Start another</Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard this focus session?"
        message="The time you have focused so far will not be kept."
        confirmLabel="Discard"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          reset();
        }}
      />
    </section>
  );
}
