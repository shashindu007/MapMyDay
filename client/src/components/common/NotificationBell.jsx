// MapMyDay · client/src/components/common/NotificationBell.jsx
// Bell with today's sent reminders and what is coming up.
// Steps 4.7, UI-16 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { useNotifications } from '../../context/NotificationContext';

const UPCOMING_SHOWN = 5;
const KIND = { pre_start: 'early reminder', start: 'start', end: '"Did you finish?"' };
const clock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export default function NotificationBell() {
  const { sent, upcoming, prefs } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const buttonRef = useRef(null);

  // The same closing rules as the user menu: Escape, or a click outside.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointerDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const newestFirst = [...sent].reverse();
  const label = sent.length === 0 ? 'Notifications' : `Notifications, ${sent.length} sent today`;

  return (
    <div className="shell-bell" ref={ref}>
      <button ref={buttonRef} type="button" className="shell-user-button shell-bell-button" aria-expanded={open} aria-controls="bell-panel" aria-label={label} onClick={() => setOpen(!open)}>
        {/* The word is for everyone; the count is a small extra, never the only signal. */}
        <Icon name="bell" />
        {sent.length > 0 && <span className="shell-bell-count" aria-hidden="true">{sent.length}</span>}
      </button>
      {open && (
        // tabIndex 0: a long list scrolls, and it has nothing inside that Tab could reach. Then the arrow keys scroll it.
        <div id="bell-panel" className="shell-user-menu shell-bell-panel" tabIndex={0} role="region" aria-label="Notifications">
          {!prefs.enabled && (
            <p className="page-note">
              Reminders are off. <Link to="/settings/reminders" onClick={() => setOpen(false)}>Turn them on in Settings</Link>
            </p>
          )}
          <h2 className="bell-title">Sent today</h2>
          {newestFirst.length === 0 ? (
            <p className="page-note">Nothing yet.</p>
          ) : (
            <ul className="bell-list">
              {newestFirst.map((entry) => (
                <li key={entry.key}>
                  <span className="task-time">{entry.at}</span> {entry.message}
                </li>
              ))}
            </ul>
          )}
          {prefs.enabled && (
            <>
              <h2 className="bell-title">Coming up</h2>
              {upcoming.length === 0 ? (
                <p className="page-note">Nothing more today.</p>
              ) : (
                <ul className="bell-list">
                  {upcoming.slice(0, UPCOMING_SHOWN).map((t) => (
                    <li key={t.key}>
                      <span className="task-time">{clock(t.fireAt)}</span> {t.title} ({KIND[t.type]})
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
