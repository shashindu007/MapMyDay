// MapMyDay · client/src/utils/notificationRules.test.js
// Tests for the reminder rules.
// Step 4.6 · Week 4 · docs/FILE-STRUCTURE.md

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFS,
  GRACE_MINUTES,
  collectDueTriggers,
  digestMessage,
  isDigestDue,
  isQuietTime,
  upcomingTriggers,
} from './notificationRules';

// Small helpers, so each test reads like a sentence.
const at = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
let n = 0;
const slotAt = (start, end, extra = {}) => ({
  key: `slot-${++n}`,
  title: 'Write report',
  status: 'pending',
  startMinutes: at(start),
  endMinutes: end ? at(end) : at(start) + 60,
  ...extra,
});
const prefs = (extra = {}) => ({ ...DEFAULT_PREFS, ...extra });
const none = () => new Set();
const typesOf = (due) => due.map((t) => t.type);

describe('collectDueTriggers', () => {
  it('fires a pre-start reminder 30 minutes before', () => {
    const due = collectDueTriggers([slotAt('10:00')], at('09:30'), prefs({ lead_minutes: 30 }), none());
    expect(typesOf(due)).toContain('pre_start');
    expect(due[0].message).toBe('Starts in 30 min: Write report (10:00)');
  });

  it('fires nothing before the reminder time', () => {
    expect(collectDueTriggers([slotAt('10:00')], at('09:29'), prefs({ lead_minutes: 30 }), none())).toEqual([]);
  });

  it('fires the start reminder at the start time', () => {
    expect(typesOf(collectDueTriggers([slotAt('10:00')], at('10:00'), prefs(), none()))).toEqual(['start']);
  });

  it('fires the "Did you finish?" reminder at the end time', () => {
    const due = collectDueTriggers([slotAt('10:00', '11:00')], at('11:00'), prefs(), none());
    expect(typesOf(due)).toEqual(['end']);
    expect(due[0].message).toMatch(/Did you finish\?/);
  });

  it('never sends the same reminder twice', () => {
    const item = slotAt('10:00');
    const first = collectDueTriggers([item], at('10:00'), prefs(), none());
    const fired = new Set(first.map((t) => t.key));
    expect(collectDueTriggers([item], at('10:01'), prefs(), fired)).toEqual([]);
  });

  it('still fires a little late (a slow background tab), but not after the grace time', () => {
    const item = slotAt('10:00');
    expect(typesOf(collectDueTriggers([item], at('10:00') + GRACE_MINUTES - 1, prefs(), none()))).toEqual(['start']);
    expect(collectDueTriggers([item], at('10:00') + GRACE_MINUTES, prefs(), none())).toEqual([]);
  });

  it('skips finished items', () => {
    for (const status of ['completed', 'missed', 'cancelled', 'skipped']) {
      expect(collectDueTriggers([slotAt('10:00', null, { status })], at('10:00'), prefs(), none())).toEqual([]);
    }
  });

  it('skips items with no time', () => {
    const anytime = { key: 'task-1', title: 'Read', status: 'pending', startMinutes: null, endMinutes: null };
    expect(collectDueTriggers([anytime], at('10:00'), prefs(), none())).toEqual([]);
  });

  it('sends nothing when reminders are switched off', () => {
    expect(collectDueTriggers([slotAt('10:00')], at('10:00'), prefs({ enabled: false }), none())).toEqual([]);
  });

  it('respects "notify on start" and "notify on end" switched off', () => {
    const p = prefs({ notify_on_start: false, notify_on_end: false });
    expect(collectDueTriggers([slotAt('10:00', '10:30')], at('10:00'), p, none())).toEqual([]);
    expect(collectDueTriggers([slotAt('10:00', '10:30')], at('10:30'), p, none())).toEqual([]);
  });

  it('does not say "starts in 10 min" once the item has started', () => {
    // A 3-minute lead and a 5-minute grace: at 10:01 the pre-start reminder is still in its grace,
    // but the item has started, so only "Starting now" makes sense.
    expect(typesOf(collectDueTriggers([slotAt('10:00')], at('10:01'), prefs({ lead_minutes: 3 }), none()))).toEqual(['start']);
  });

  it('does not say "starting now" for an item that has already ended', () => {
    // A 2-minute item: at 10:02 its start reminder is still in grace, but it has ended.
    expect(typesOf(collectDueTriggers([slotAt('10:00', '10:02')], at('10:02'), prefs(), none()))).toEqual(['end']);
  });

  it('gives a moved slot a new reminder (the key holds the time)', () => {
    const before = collectDueTriggers([slotAt('10:00', null, { key: 'slot-x' })], at('10:00'), prefs(), none());
    const fired = new Set(before.map((t) => t.key));
    const moved = collectDueTriggers([slotAt('10:30', null, { key: 'slot-x' })], at('10:30'), prefs(), fired);
    expect(typesOf(moved)).toEqual(['start']);
  });

  it('no pre-start reminder that would fall on the day before', () => {
    expect(upcomingTriggers([slotAt('00:05')], 0, prefs({ lead_minutes: 10 })).map((t) => t.type)).not.toContain('pre_start');
  });

  it('a lead of 0 means no pre-start reminder', () => {
    expect(upcomingTriggers([slotAt('10:00')], 0, prefs({ lead_minutes: 0 })).map((t) => t.type)).toEqual(['start', 'end']);
  });
});

describe('upcomingTriggers', () => {
  it('lists what is still coming today, in time order', () => {
    const list = upcomingTriggers([slotAt('14:00', '15:00'), slotAt('11:00', '12:00')], at('10:55'), prefs());
    expect(list.map((t) => [t.type, t.fireAt])).toEqual([
      ['start', at('11:00')],
      ['end', at('12:00')],
      ['pre_start', at('13:50')],
      ['start', at('14:00')],
      ['end', at('15:00')],
    ]);
  });
});

describe('isQuietTime', () => {
  const quiet = (start, end, enabled = true) => ({ enabled, start, end });

  it('is quiet inside hours that cross midnight', () => {
    expect(isQuietTime(at('23:00'), quiet('22:00', '07:00'))).toBe(true);
    expect(isQuietTime(at('06:59'), quiet('22:00', '07:00'))).toBe(true);
    expect(isQuietTime(at('07:00'), quiet('22:00', '07:00'))).toBe(false);
    expect(isQuietTime(at('12:00'), quiet('22:00', '07:00'))).toBe(false);
  });

  it('is quiet inside hours on the same day', () => {
    expect(isQuietTime(at('13:30'), quiet('13:00', '14:00'))).toBe(true);
    expect(isQuietTime(at('14:00'), quiet('13:00', '14:00'))).toBe(false);
  });

  it('is never quiet when switched off, or when start equals end', () => {
    expect(isQuietTime(at('23:00'), quiet('22:00', '07:00', false))).toBe(false);
    expect(isQuietTime(at('23:00'), quiet('22:00', '22:00'))).toBe(false);
  });
});

describe('the morning summary', () => {
  const on = prefs({ daily_digest: true, digest_time: '08:00' });

  it('is due from its time, once, for 3 hours', () => {
    expect(isDigestDue(at('07:59'), on, false)).toBe(false);
    expect(isDigestDue(at('08:00'), on, false)).toBe(true);
    expect(isDigestDue(at('10:59'), on, false)).toBe(true);
    expect(isDigestDue(at('11:00'), on, false)).toBe(false);
    expect(isDigestDue(at('08:30'), on, true)).toBe(false); // sent already
    expect(isDigestDue(at('08:30'), prefs({ daily_digest: false }), false)).toBe(false);
  });

  it('says how many things and what is next', () => {
    const items = [slotAt('09:00', '10:00', { title: 'Gym' }), slotAt('11:00', '12:00', { title: 'Study' }), slotAt('07:00', '07:30', { status: 'completed' })];
    expect(digestMessage(items, at('08:00'))).toBe('2 things planned today. The next starts at 09:00: Gym.');
    expect(digestMessage([], at('08:00'))).toMatch(/^Nothing planned today/);
  });
});
