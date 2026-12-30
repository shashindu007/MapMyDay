// MapMyDay · client/src/utils/focusTimer.js
// The focus timer's rules: start, pause, resume, finish, and the time left. Pure functions.
// Steps 4.1, 4.2, UI-11 · Week 4 · docs/FILE-STRUCTURE.md

import { wallTime } from './dates';

// THE BIG IDEA: we never count seconds. A counter that adds 1 every second is wrong after a
// refresh (it starts again at 0), in a background tab (browsers slow timers down there), and
// after the laptop sleeps (nothing runs at all). Instead we save WHEN the timer started and
// how long it was paused. The time left is then always a sum with the real clock:
//
//   elapsed   = (now - startedAt) - pausedMs
//   remaining = durationMs - elapsed
//
// Every function here takes `now` as an argument instead of reading the clock itself.
// Same input, same answer: easy to check by hand and to test later with Vitest.

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 480; // 8 hours: a full working day in one sitting is more than enough
export const PRESET_MINUTES = [15, 25, 45, 60];

export const DEFAULT_MINUTES = 25;
export const BREAK_MINUTES = 5;
const FEW_MINUTES = 10;

// How long to focus on a slot. Normally the time it has left, so the timer does not run past its end.
// With only a few minutes left that is too short to get anything done, so DEFAULT_MINUTES is offered
// (extended: true, and the page says why). Not for a slot that is short itself: 5 minutes of
// stretching must not become 25.
export const slotOffer = (slot, nowMinutes) => {
  const left = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, slot.endMinutes - nowMinutes));
  const extended = left < FEW_MINUTES && slot.endMinutes - slot.startMinutes >= DEFAULT_MINUTES;
  return { minutes: extended ? DEFAULT_MINUTES : left, left, extended };
};

const MINUTE_MS = 60 * 1000;
const STATUSES = new Set(['idle', 'running', 'paused', 'done']);
const MODES = new Set(['bound', 'adhoc', 'break']);

export const IDLE = Object.freeze({ status: 'idle' });

// A saved timer comes from localStorage, which anyone can edit in DevTools.
// Check its shape before trusting it; anything odd becomes IDLE instead of a crash.
export const isValidTimer = (timer) => {
  if (!timer || !STATUSES.has(timer.status)) return false;
  if (timer.status === 'idle') return true;
  const isTime = (n) => Number.isFinite(n) && n >= 0;
  return (
    typeof timer.title === 'string' &&
    MODES.has(timer.mode) &&
    isTime(timer.startedAt) &&
    isTime(timer.pausedMs) &&
    Number.isFinite(timer.durationMs) &&
    timer.durationMs >= MIN_MINUTES * MINUTE_MS &&
    (timer.status !== 'paused' || isTime(timer.pausedAt)) &&
    (timer.status !== 'done' || isTime(timer.endedAt))
  );
};

const clampMinutes = (minutes) => Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(Number(minutes) || MIN_MINUTES)));

// 'bound' without a slot is just free work.
const modeOf = ({ mode, slotId }) => (mode === 'break' || (mode === 'bound' && slotId) ? mode : 'adhoc');

// settings: { id, mode: 'bound' | 'adhoc' | 'break', title, minutes, category, goal, slotId }
// id: a new random id per session (the caller makes it, so this function stays pure).
// 'bound' is a session for one schedule slot (slotId). 'adhoc' is free work with its own title.
// 'break' is the rest after a session: the same clock, but it is never saved and completes nothing.
export const startTimer = (settings, now) => ({
  status: 'running',
  id: settings.id ?? `s${now}`,
  mode: modeOf(settings),
  title: String(settings.title ?? '').trim(),
  category: String(settings.category ?? '').trim(),
  goal: String(settings.goal ?? '').trim(),
  slotId: settings.mode === 'bound' ? (settings.slotId ?? null) : null,
  durationMs: clampMinutes(settings.minutes) * MINUTE_MS,
  startedAt: now,
  pausedAt: null, // set while paused
  pausedMs: 0, // all the paused time so far
  endedAt: null,
  endReason: null, // 'time_up' or 'stopped'
});

// How much focus time has passed. A paused or finished timer is frozen at that moment.
export const elapsedMs = (timer, now) => {
  if (timer.status === 'idle') return 0;
  const until = timer.endedAt ?? timer.pausedAt ?? now;
  // Math.max: if someone moves the computer's clock backwards, show 0, never a negative time.
  return Math.min(timer.durationMs, Math.max(0, until - timer.startedAt - timer.pausedMs));
};

export const remainingMs = (timer, now) => (timer.status === 'idle' ? 0 : timer.durationMs - elapsedMs(timer, now));

// Each change returns a NEW object (never edits the old one), so React sees the change.
// A change that makes no sense in the current state returns the same timer: nothing happens.

export const pauseTimer = (timer, now) => (timer.status === 'running' ? { ...timer, status: 'paused', pausedAt: now } : timer);

export const resumeTimer = (timer, now) =>
  timer.status === 'paused'
    ? { ...timer, status: 'running', pausedMs: timer.pausedMs + Math.max(0, now - timer.pausedAt), pausedAt: null }
    : timer;

// Finish now: by hand ("Finish"), or because the time ran out.
export const finishTimer = (timer, now) => {
  if (timer.status !== 'running' && timer.status !== 'paused') return timer;
  // The moment the time really ran out. If the laptop slept through it, that moment is in the
  // past, and we use it: the session lasted its full length, not "until I opened the lid".
  const naturalEnd = timer.startedAt + timer.pausedMs + timer.durationMs;
  const endedAt = timer.status === 'paused' ? timer.pausedAt : Math.min(now, naturalEnd);
  const finished = { ...timer, status: 'done', pausedAt: null, endedAt };
  return { ...finished, endReason: remainingMs(finished, now) <= 0 ? 'time_up' : 'stopped' };
};

// Called on every tick and when a tab comes back: a running timer whose time is over becomes 'done'.
export const settleTimer = (timer, now) =>
  timer.status === 'running' && remainingMs(timer, now) <= 0 ? finishTimer(timer, now) : timer;

// Which part of the session is it: 'start' (the first half), 'half' (the second) or 'end'? The focus
// screen tells a screen reader when this changes, and not every second.
export const focusMilestone = (timer, elapsed) => {
  if (timer.status === 'idle') return null;
  if (timer.status === 'done') return 'end';
  return elapsed * 2 >= timer.durationMs ? 'half' : 'start';
};

// Whole minutes, for "You focused 23 of 25 minutes". Rounded DOWN: 59 seconds is not a minute.
export const toMinutes = (ms) => Math.floor(ms / MINUTE_MS);

// Step 4.2: a finished timer as the body for POST /api/analytics/focus-session.
// The day and times are the user's own (their timezone), like everything the server stores.
// null when it is not finished, a break, or shorter than a minute: that is not worth a record.
export const sessionFromTimer = (timer, timeZone) => {
  if (timer.status !== 'done' || timer.mode === 'break') return null;
  const actual = toMinutes(elapsedMs(timer, timer.endedAt));
  if (actual < 1) return null;
  const start = wallTime(timeZone, new Date(timer.startedAt)); // 'YYYY-MM-DDTHH:MM'
  const end = wallTime(timeZone, new Date(timer.endedAt));
  return {
    client_id: timer.id ?? `s${timer.startedAt}`, // a timer saved before ids existed
    date: start.slice(0, 10),
    start_time: start.slice(11),
    end_time: end.slice(11),
    target_minutes: toMinutes(timer.durationMs),
    actual_minutes: actual,
    // On the clock, pauses included. Never more than a day, never less than the focused time.
    duration_minutes: Math.min(24 * 60, Math.max(actual, toMinutes(timer.endedAt - timer.startedAt))),
    title: timer.title,
    category: timer.category,
    goal: timer.goal,
    schedule_task: timer.mode === 'bound' ? timer.slotId : null,
  };
};

// 1500000 -> '25:00', 3723000 -> '1:02:03'. Seconds round UP, so a fresh 25-minute timer
// shows 25:00 (not 24:59) and 0:00 appears only when the time is really over.
export const formatClock = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};
