// MapMyDay · client/src/utils/focusTimer.test.js
// Tests for focusTimer.js: start, pause, sleep, finish, breaks, damaged saved data, what is sent to the server.
// UI-11 · docs/design/UI-11-focus-scene.md

import { describe, expect, it } from 'vitest';
import {
  IDLE,
  elapsedMs,
  finishTimer,
  focusMilestone,
  formatClock,
  isValidTimer,
  pauseTimer,
  remainingMs,
  resumeTimer,
  sessionFromTimer,
  settleTimer,
  slotOffer,
  startTimer,
  toMinutes,
} from './focusTimer';

const MIN = 60 * 1000;
const T0 = Date.UTC(2026, 11, 30, 6, 30); // 12:00 in Colombo
const start = (settings) => startTimer({ id: 'session-1', mode: 'adhoc', title: 'Read', minutes: 25, ...settings }, T0);

describe('the time', () => {
  it('counts down from the full time and rounds seconds up', () => {
    const timer = start();
    expect(formatClock(remainingMs(timer, T0))).toBe('25:00');
    expect(formatClock(remainingMs(timer, T0 + 1))).toBe('25:00');
    expect(remainingMs(timer, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(formatClock(3723000)).toBe('1:02:03');
  });

  it('is the same after a refresh', () => {
    const saved = JSON.parse(JSON.stringify(start()));
    expect(isValidTimer(saved)).toBe(true);
    expect(remainingMs(saved, T0 + 10 * MIN)).toBe(15 * MIN);
  });

  it('stands still while paused, and goes on after it', () => {
    const paused = pauseTimer(start(), T0 + 10 * MIN);
    expect(remainingMs(paused, T0 + 14 * MIN)).toBe(15 * MIN);
    const resumed = resumeTimer(paused, T0 + 15 * MIN);
    expect(remainingMs(resumed, T0 + 20 * MIN)).toBe(10 * MIN);
  });

  it('is never below 0 when the computer clock is moved back', () => {
    expect(elapsedMs(start(), T0 - 5 * MIN)).toBe(0);
  });
});

describe('the end', () => {
  it('uses the real end when the computer slept through it', () => {
    const done = settleTimer(start(), T0 + 180 * MIN);
    expect(done).toMatchObject({ status: 'done', endReason: 'time_up', endedAt: T0 + 25 * MIN });
    expect(toMinutes(elapsedMs(done, T0 + 999 * MIN))).toBe(25);
  });

  it('does nothing before the time is up', () => {
    const timer = start();
    expect(settleTimer(timer, T0 + 24 * MIN)).toBe(timer);
  });

  it('keeps only the focused time when finished early or while paused', () => {
    const early = finishTimer(start(), T0 + 7 * MIN);
    expect(early.endReason).toBe('stopped');
    expect(toMinutes(elapsedMs(early, T0 + 50 * MIN))).toBe(7);
    const paused = finishTimer(pauseTimer(start(), T0 + 10 * MIN), T0 + 40 * MIN);
    expect(toMinutes(elapsedMs(paused, T0 + 50 * MIN))).toBe(10);
  });

  it('ignores a change that makes no sense', () => {
    const timer = start();
    const done = finishTimer(timer, T0 + 7 * MIN);
    expect(resumeTimer(timer, T0)).toBe(timer);
    expect(pauseTimer(done, T0)).toBe(done);
    expect(finishTimer(done, T0)).toBe(done);
    expect(finishTimer(IDLE, T0)).toBe(IDLE);
  });
});

describe('startTimer', () => {
  it('needs a slot for bound mode', () => {
    expect(start({ mode: 'bound', slotId: 'slot-1' })).toMatchObject({ mode: 'bound', slotId: 'slot-1' });
    expect(start({ mode: 'bound' })).toMatchObject({ mode: 'adhoc', slotId: null });
  });

  it('keeps the minutes between 1 and 480', () => {
    expect(start({ minutes: 9999 }).durationMs).toBe(480 * MIN);
    expect(start({ minutes: 0 }).durationMs).toBe(1 * MIN);
  });
});

describe('isValidTimer', () => {
  it('refuses damaged saved data', () => {
    const good = start();
    const bad = [null, {}, { status: 'running' }, { ...good, mode: 'x' }, { ...good, durationMs: 0 }, { ...good, startedAt: 'x' }, { ...good, status: 'paused', pausedAt: null }];
    for (const timer of bad) expect(isValidTimer(timer)).toBe(false);
  });
});

describe('sessionFromTimer', () => {
  it('gives the day and times of the user, not of UTC', () => {
    const late = startTimer({ id: 'session-2', mode: 'adhoc', title: 'Read', minutes: 25 }, Date.UTC(2026, 11, 30, 20, 0));
    const session = sessionFromTimer(settleTimer(late, Date.UTC(2026, 11, 30, 21, 0)), 'Asia/Colombo');
    expect(session).toMatchObject({ client_id: 'session-2', date: '2026-12-31', start_time: '01:30', end_time: '01:55', actual_minutes: 25, target_minutes: 25 });
  });

  it('counts pauses in the time on the clock only', () => {
    const resumed = resumeTimer(pauseTimer(start(), T0 + 10 * MIN), T0 + 15 * MIN);
    const session = sessionFromTimer(settleTimer(resumed, T0 + 60 * MIN), 'UTC');
    expect(session).toMatchObject({ actual_minutes: 25, duration_minutes: 30 });
  });

  it('saves nothing while running, under a minute, or for a break', () => {
    expect(sessionFromTimer(start(), 'UTC')).toBeNull();
    expect(sessionFromTimer(finishTimer(start(), T0 + 59 * 1000), 'UTC')).toBeNull();
    const rest = start({ mode: 'break', title: 'Break', minutes: 5 });
    expect(isValidTimer(rest)).toBe(true);
    expect(sessionFromTimer(settleTimer(rest, T0 + 5 * MIN), 'UTC')).toBeNull();
  });
});

describe('slotOffer', () => {
  const slot = { startMinutes: 540, endMinutes: 600 }; // 9:00 to 10:00

  it('offers the time that is left', () => {
    expect(slotOffer(slot, 555)).toEqual({ minutes: 45, left: 45, extended: false });
    expect(slotOffer(slot, 590)).toEqual({ minutes: 10, left: 10, extended: false });
  });

  it('offers 25 when fewer than 10 minutes are left', () => {
    expect(slotOffer(slot, 591)).toEqual({ minutes: 25, left: 9, extended: true });
    expect(slotOffer(slot, 599)).toEqual({ minutes: 25, left: 1, extended: true });
  });

  it('never makes a short slot longer than it is', () => {
    expect(slotOffer({ startMinutes: 540, endMinutes: 545 }, 540)).toEqual({ minutes: 5, left: 5, extended: false });
    expect(slotOffer({ startMinutes: 540, endMinutes: 555 }, 550)).toMatchObject({ minutes: 5, extended: false });
  });
});

describe('focusMilestone', () => {
  it('changes only at half time and at the end', () => {
    const timer = start();
    const at = (minutes) => focusMilestone(timer, minutes * MIN);
    expect([0, 12, 12.5, 24.9].map(at)).toEqual(['start', 'start', 'half', 'half']);
    expect(focusMilestone(settleTimer(timer, T0 + 25 * MIN), 25 * MIN)).toBe('end');
    expect(focusMilestone(IDLE, 0)).toBeNull();
  });
});
