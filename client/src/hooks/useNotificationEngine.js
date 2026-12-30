// MapMyDay · client/src/hooks/useNotificationEngine.js
// Wakes every 30 s, asks notificationRules what is due, delivers it once.
// Step 4.7, UI-11 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { todayIn } from '../utils/dates';
import {
  DEFAULT_PREFS,
  collectDueTriggers,
  digestMessage,
  isDigestDue,
  isQuietTime,
  upcomingTriggers,
} from '../utils/notificationRules';
import { addToSentLog, readSentLog, releaseLead, tryLead, userKey } from '../utils/storage';
import useTodayItems, { readNowMinutes } from './useTodayItems';

const TICK_MS = 30 * 1000; // how often the engine wakes
const LEAD_RENEW_MS = 10 * 1000; // how often the leader tab says "I am still here"
const LEAD_TTL_MS = 25 * 1000; // a leader that has not renewed for this long is gone

const DIGEST_KEY = 'digest';

// The user's settings on top of the defaults. An account made before Step 4.7, or a cached user
// in localStorage, may have no settings or only some of them.
export const mergePrefs = (saved) => ({
  ...DEFAULT_PREFS,
  ...saved,
  quiet_hours: { ...DEFAULT_PREFS.quiet_hours, ...saved?.quiet_hours },
});

const clock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export const notificationSupport = () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

// A system notification, for when nobody can see the page. Only when the user switched it on (wanted),
// the browser allows it, and the tab is hidden. When the tab is open, the page itself says it.
// tag: a second one with the same tag replaces the first, so two tabs do not show it twice.
export const notifyIfHidden = (message, tag, wanted) => {
  if (!wanted || notificationSupport() !== 'granted' || document.visibilityState !== 'hidden') return;
  try {
    new Notification('MapMyDay', { body: message, tag });
  } catch {
    // Some phones only allow notifications from a service worker. The message in the page is enough.
  }
};

// THE DOING PART. notificationRules.js decides what is due; this hook only:
//   1. wakes every 30 seconds (and when the tab comes back),
//   2. checks that this tab is the leader, and that it is not quiet time,
//   3. delivers what the rules return (a toast, and a browser notification if allowed),
//   4. writes each one to today's sent list, so it is never sent twice.
export default function useNotificationEngine() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const { items, nowMinutes, isLoaded, refresh } = useTodayItems();
  const prefs = useMemo(() => mergePrefs(user.notification_preferences), [user.notification_preferences]);

  const tz = user.timezone;
  const logKey = userKey(user.id, 'notified');
  const leaderKey = userKey(user.id, 'notify-leader');
  const [log, setLog] = useState(() => readSentLog(logKey, todayIn(tz)));
  // One id per open tab, made once. Two tabs never share it.
  const [tabId] = useState(() => Math.random().toString(36).slice(2));

  // The tick reads the LATEST items and settings. A ref, so the 30-second timer below does not
  // have to be stopped and started again every time an item changes.
  const tick = useRef(() => {});
  useEffect(() => {
    tick.current = () => {
      // Not loaded, or it failed: then "no items" is not a free day, and the morning summary must not say so.
      if (!isLoaded || !prefs.enabled) return;
      if (!tryLead(leaderKey, tabId, Date.now(), LEAD_TTL_MS)) return; // another tab sends

      const now = readNowMinutes(tz);
      const today = todayIn(tz);
      // Read from storage, not from state: the tab that led before us may have sent some.
      const fired = new Set(readSentLog(logKey, today).sent.map((entry) => entry.key));

      const due = collectDueTriggers(items, now, prefs, fired);
      if (isDigestDue(now, prefs, fired.has(DIGEST_KEY))) {
        due.unshift({ key: DIGEST_KEY, type: 'digest', title: 'Morning summary', message: digestMessage(items, now) });
      }
      if (due.length === 0) return;
      // Quiet time: show nothing and write nothing. A reminder that is still due when the quiet
      // time ends arrives then; one whose moment has passed by then is dropped by the rules.
      if (isQuietTime(now, prefs.quiet_hours)) return;

      for (const trigger of due) {
        pushToast(trigger.message, 'info');
        notifyIfHidden(trigger.message, trigger.key, prefs.browser_push);
      }
      const entries = due.map(({ key, type, title, message }) => ({ key, type, title, message, at: clock(now) }));
      setLog(addToSentLog(logKey, today, entries));
    };
  });

  // The 30-second clock, the leader's 10-second renewal, and waking when the tab comes back.
  useEffect(() => {
    const run = () => tick.current();
    const timer = setInterval(run, TICK_MS);
    const renew = setInterval(() => tryLead(leaderKey, tabId, Date.now(), LEAD_TTL_MS), LEAD_RENEW_MS);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      refresh(); // the day may have changed on another device
      run();
    };
    const stepDown = () => releaseLead(leaderKey, tabId);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pagehide', stepDown);
    return () => {
      clearInterval(timer);
      clearInterval(renew);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pagehide', stepDown);
      stepDown();
    };
  }, [leaderKey, refresh, tabId]);

  // Run once as soon as the day's items have loaded, so a reminder due right now is not 30 s late.
  useEffect(() => {
    if (isLoaded) tick.current();
  }, [isLoaded]);

  // Another tab sent something: show it in this tab's bell too.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === logKey) setLog(readSentLog(logKey, todayIn(tz)));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [logKey, tz]);

  // For the bell. A new day shows an empty list even before anything is sent.
  const sent = log.date === todayIn(tz) ? log.sent : [];
  const upcoming = useMemo(() => upcomingTriggers(items, nowMinutes, prefs), [items, nowMinutes, prefs]);

  return { sent, upcoming, prefs };
}
