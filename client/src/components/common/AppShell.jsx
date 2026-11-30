// MapMyDay · client/src/components/common/AppShell.jsx
// Top bar: links, date, New task (opens the schedule editor), bell, user menu, mobile menu.
// Steps 2.5, 3.3, 4.1, 4.7, 5.8 · Weeks 2, 3, 4, 5 · docs/FILE-STRUCTURE.md

import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFocus } from '../../context/FocusContext';
import { useScheduleEditor } from '../../context/ScheduleEditorContext';
import { useTheme } from '../../context/ThemeContext';
import { todayIn } from '../../utils/dates';
import { formatClock } from '../../utils/focusTimer';
import ScheduleEditor from '../schedule/ScheduleEditor';
import Button from './Button';
import NotificationBell from './NotificationBell';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/today', label: 'Today' },
  { to: '/week', label: 'Week' },
  { to: '/tasks', label: 'Tasks' },
  { to: '/routines', label: 'Routines' },
  { to: '/wallet', label: 'Wallet' },
  { to: '/analytics', label: 'Analytics' },
];

const DATE_FORMAT = { weekday: 'long', day: 'numeric', month: 'long' };

// The hour and the date in the user's own timezone, so "today" here matches "today" on the server.
const readNow = (timeZone) => {
  const now = new Date();
  try {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(now));
    const date = new Intl.DateTimeFormat(undefined, { ...DATE_FORMAT, timeZone }).format(now);
    return { hour, date };
  } catch {
    // A timezone this browser does not know: use the computer's own time.
    return { hour: now.getHours(), date: now.toLocaleDateString(undefined, DATE_FORMAT) };
  }
};

const greetingFor = (hour) => {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

// A small link in the top bar while a focus timer runs, so it is never forgotten on another page.
// Its own component on purpose: it reads the timer, which changes every second, so only this
// little link draws again each second, not the whole top bar.
function FocusBadge() {
  const { status, remainingMs } = useFocus();
  if (status === 'idle') return null;
  const words = { running: 'Focus', paused: 'Paused', done: 'Focus done' }[status];
  const label = status === 'done' ? 'Focus session finished. Open Today' : `${words}, ${formatClock(remainingMs)} left. Open Today`;
  return (
    <Link to="/today" className={`shell-focus ${status}`} aria-label={label}>
      {words}
      {status !== 'done' && <span className="shell-focus-time">{formatClock(remainingMs)}</span>}
    </Link>
  );
}

// The frame around every private page: the top bar, then the page itself where <Outlet /> is.
export default function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { openEditor } = useScheduleEditor();
  const [navOpen, setNavOpen] = useState(false); // the links, on a small screen
  const [userOpen, setUserOpen] = useState(false); // the menu under the user's name
  const userMenuRef = useRef(null);
  const menuButtonRef = useRef(null);

  // Step 5.8: on a small screen, Escape closes the open links too, and the focus goes back to
  // the Menu button (it may have been on one of the links that are now hidden).
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      setNavOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [navOpen]);

  // While the user menu is open: Escape closes it, and so does a click anywhere outside it.
  useEffect(() => {
    if (!userOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setUserOpen(false);
    };
    const onPointerDown = (e) => {
      if (!userMenuRef.current?.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    // Clean up, or every open and close would leave one more listener behind.
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [userOpen]);

  const { hour, date } = readNow(user.timezone);

  return (
    <div className="shell">
      {/* Step 5.8: the first Tab stop on every page. Without it, a keyboard user passes about a
          dozen top-bar controls on every page before reaching the page itself. Hidden until focused. */}
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault(); // move the focus, but keep "#main" out of the address bar
          document.getElementById('main')?.focus();
        }}
      >
        Skip to main content
      </a>
      <header className="shell-header">
        <div className="shell-bar">
          <Link to="/dashboard" className="shell-brand">
            MapMyDay
          </Link>

          {/* Only shown on a small screen (see App.css). aria-expanded tells a screen reader if the links are open. */}
          <button
            ref={menuButtonRef}
            type="button"
            className="shell-menu-button"
            aria-expanded={navOpen}
            aria-controls="main-nav"
            onClick={() => setNavOpen(!navOpen)}
          >
            Menu
          </button>

          <nav id="main-nav" className={navOpen ? 'shell-nav open' : 'shell-nav'} aria-label="Main">
            {LINKS.map((link) => (
              // NavLink adds the class "active" by itself when its page is open.
              <NavLink key={link.to} to={link.to} className="shell-link" onClick={() => setNavOpen(false)}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <FocusBadge />

          {/* The guide's check for Step 3.3: this button opens the schedule editor from EVERY page. */}
          <Button className="shell-new" onClick={() => openEditor(todayIn(user.timezone))}>
            New task
          </Button>

          <NotificationBell />

          <div className="shell-user" ref={userMenuRef}>
            <button
              type="button"
              className="shell-user-button"
              aria-expanded={userOpen}
              aria-controls="user-menu"
              onClick={() => setUserOpen(!userOpen)}
            >
              {user.name}
            </button>
            {userOpen && (
              <div id="user-menu" className="shell-user-menu">
                <p className="shell-user-email">{user.email}</p>
                <Link to="/settings" className="shell-user-item" onClick={() => setUserOpen(false)}>
                  Settings
                </Link>
                <button type="button" className="shell-user-item" onClick={toggleTheme}>
                  Switch to {theme === 'dark' ? 'light' : 'dark'} mode
                </button>
                <button type="button" className="shell-user-item" onClick={logout}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="shell-greeting">
          <span>
            {greetingFor(hour)}, {user.name}
          </span>
          <span className="shell-date">{date}</span>
        </p>
      </header>

      {/* The router puts the page for the current address here. */}
      {/* id="main": where the skip link goes. tabIndex -1: the focus can be put here by the link
          (and by RouteFocus), but Tab never stops on it. */}
      <main id="main" className="shell-main" tabIndex={-1}>
        <Outlet />
      </main>

      {/* The one schedule editor. It stays closed until some page calls openEditor(date). */}
      <ScheduleEditor />
    </div>
  );
}
