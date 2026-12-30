// MapMyDay · client/src/components/common/AppShell.jsx
// The frame of every private page: side rail on a wide screen, top bar and bottom bar on a small one.
// Plan day (opens the schedule editor), focus badge, bell, user menu.
// Steps 2.5, 3.3, 4.1, 4.7, 5.8, UI-04, UI-11, UI-15, UI-16 · Weeks 2, 3, 4, 5 · docs/design/UI-04-navigation.md

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFocus } from '../../context/FocusContext';
import { useScheduleEditor } from '../../context/ScheduleEditorContext';
import { useTheme } from '../../context/ThemeContext';
import { todayIn } from '../../utils/dates';
import { formatClock } from '../../utils/focusTimer';
import ScheduleEditor from '../schedule/ScheduleEditor';
import Button from './Button';
import Icon, { Logo } from './Icon';
import NotificationBell from './NotificationBell';
import PageGuard from './PageGuard';

// Three groups: the days, the things to do, the look back. `also`: another address that belongs to
// the same place, so the link stays marked there.
const LINK_GROUPS = [
  [
    { to: '/today', label: 'Today', icon: 'today' },
    { to: '/dashboard', label: 'Calendar', icon: 'calendar' },
    { to: '/week', label: 'Week', icon: 'week' },
  ],
  [
    { to: '/tasks', label: 'Tasks', icon: 'tasks' },
    { to: '/routines', label: 'Routines', icon: 'routines' },
  ],
  [
    { to: '/wallet', label: 'Wallet', icon: 'wallet' },
    { to: '/analytics', label: 'Insights', icon: 'insights', also: '/focus-metrics' },
  ],
];
const ALL_LINKS = LINK_GROUPS.flat();

// The bottom bar on a phone has room for five places. The rest is behind More.
const TAB_LINKS = ALL_LINKS.filter((link) => ['/today', '/dashboard', '/tasks'].includes(link.to));
const MORE_LINKS = [...ALL_LINKS.filter((link) => !TAB_LINKS.includes(link)), { to: '/settings', label: 'Settings', icon: 'settings' }];

function NavItem({ link, className, onClick }) {
  const { pathname } = useLocation();
  // NavLink adds "active" and aria-current="page" by itself on its own address.
  return (
    <NavLink to={link.to} className={({ isActive }) => `${className} ${isActive || pathname === link.also ? 'active' : ''}`} onClick={onClick}>
      <Icon name={link.icon} size={22} />
      {link.label}
    </NavLink>
  );
}

// A small link in the frame while a focus timer runs, so it is never forgotten on another page.
// Its own component on purpose: it reads the timer, which changes every second, so only this
// little link draws again each second, not the whole frame.
function FocusBadge() {
  const { timer, status, remainingMs } = useFocus();
  if (status === 'idle') return null;
  const isBreak = timer.mode === 'break';
  const words = { running: isBreak ? 'Break' : 'Focus', paused: 'Paused', done: isBreak ? 'Break over' : 'Focus done' }[status];
  return (
    <Link to="/focus" state={{ inApp: true }} className={`shell-focus ${status}`}>
      <Icon name="focus" />
      <span className="shell-focus-word">{words}</span>{' '}
      {status !== 'done' && <span className="shell-focus-time">{formatClock(remainingMs)}</span>}
      <span className="visually-hidden">{status === 'done' ? '' : ' left'}. Open the focus screen</span>
    </Link>
  );
}

// Closes an open menu on Escape (and gives the focus back to its button) or on a click outside it.
function useMenuClose(open, close, boxRef, buttonRef) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      close();
      buttonRef.current?.focus(); // it may have been on a link that is now gone
    };
    const onPointerDown = (e) => {
      if (!boxRef.current?.contains(e.target)) close();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    // Clean up, or every open and close would leave one more listener behind.
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, close, boxRef, buttonRef]);
}

function UserMenu() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const boxRef = useRef(null);
  const buttonRef = useRef(null);
  useMenuClose(open, close, boxRef, buttonRef);

  return (
    <div className="shell-user" ref={boxRef}>
      <button ref={buttonRef} type="button" className="shell-user-button" aria-expanded={open} aria-controls="user-menu" onClick={() => setOpen(!open)}>
        {/* The first name is enough here, and it fits a phone. The menu has the rest. */}
        <span className="shell-user-name">{user.name.trim().split(/\s+/)[0]}</span>
        <span className="visually-hidden">: your account</span>
        <Icon name="up" size={14} />
      </button>
      {open && (
        <div id="user-menu" className="shell-user-menu">
          <p className="shell-user-email">
            <strong>{user.name}</strong>
            <br />
            {user.email}
          </p>
          <Link to="/settings" className="shell-user-item" onClick={close}>
            <Icon name="settings" /> Settings
          </Link>
          <button type="button" className="shell-user-item" onClick={toggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'night'} /> Switch to {theme === 'dark' ? 'light' : 'dark'} mode
          </button>
          <button type="button" className="shell-user-item" onClick={logout}>
            <Icon name="logout" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

// The bottom bar of a small screen: the places used most, within reach of a thumb.
function TabBar({ onPlan }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const boxRef = useRef(null);
  const buttonRef = useRef(null);
  useMenuClose(open, close, boxRef, buttonRef);
  const inMore = MORE_LINKS.some((link) => pathname.startsWith(link.to) || link.also === pathname); // also /settings/region

  return (
    <nav className="shell-tabs" aria-label="Main" ref={boxRef}>
      <NavItem link={TAB_LINKS[0]} className="shell-tab" onClick={close} />
      <NavItem link={TAB_LINKS[1]} className="shell-tab" onClick={close} />
      <button type="button" className="shell-tab shell-tab-plan" onClick={onPlan}>
        <span className="shell-tab-disc">
          <Icon name="plus" size={24} />
        </span>
        Plan day
      </button>
      <NavItem link={TAB_LINKS[2]} className="shell-tab" onClick={close} />
      <button
        ref={buttonRef}
        type="button"
        className={inMore ? 'shell-tab active' : 'shell-tab'}
        aria-expanded={open}
        aria-controls="more-menu"
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" size={22} />
        More
      </button>
      {open && (
        <div id="more-menu" className="shell-more">
          {MORE_LINKS.map((link) => (
            <NavItem key={link.to} link={link} className="shell-link" onClick={close} />
          ))}
        </div>
      )}
    </nav>
  );
}

// The frame around every private page. The router puts the page for the current address where
// <Outlet /> is. The rail's links and the bottom bar are never shown together (App.css): the hidden
// one is display: none, so the keyboard and a screen reader only meet one of them.
export default function AppShell() {
  const { user } = useAuth();
  const { openEditor } = useScheduleEditor();
  const planToday = () => openEditor(todayIn(user.timezone));

  return (
    <div className="shell">
      {/* Step 5.8: the first Tab stop on every page. Without it, a keyboard user passes about a
          dozen controls on every page before reaching the page itself. Hidden until focused. */}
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

      <header className="shell-rail">
        <Link to="/today" className="shell-brand">
          <Logo />
          MapMyDay
        </Link>

        {/* The guide's check for Step 3.3: this button opens the schedule editor from EVERY page. */}
        <Button className="shell-plan" onClick={planToday}>
          <Icon name="plus" /> Plan day
        </Button>

        <nav className="shell-nav" aria-label="Main">
          {LINK_GROUPS.map((group) => (
            <ul key={group[0].to} className="shell-group">
              {group.map((link) => (
                <li key={link.to}>
                  <NavItem link={link} className="shell-link" />
                </li>
              ))}
            </ul>
          ))}
        </nav>

        <div className="shell-tools">
          <FocusBadge />
          <NotificationBell />
          <UserMenu />
        </div>
      </header>

      {/* id="main": where the skip link goes. tabIndex -1: the focus can be put here by the link
          (and by RouteFocus), but Tab never stops on it. */}
      <main id="main" className="shell-main" tabIndex={-1}>
        <PageGuard>
          <Outlet />
        </PageGuard>
      </main>

      <TabBar onPlan={planToday} />

      {/* The one schedule editor. It stays closed until some page calls openEditor(date). */}
      <ScheduleEditor />
    </div>
  );
}
