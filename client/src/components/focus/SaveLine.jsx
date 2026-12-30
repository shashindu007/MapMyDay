// MapMyDay · client/src/components/focus/SaveLine.jsx
// One line under a finished focus session that says if it is saved. Used on Today and on the focus screen.
// Steps 4.2, UI-11 · Week 4 · docs/FILE-STRUCTURE.md

import Button from '../common/Button';

// saveStatus: from useFocus(). mode: the timer's mode, 'bound' or 'adhoc'.
export default function SaveLine({ saveStatus, mode, onRetry }) {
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
