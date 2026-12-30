// MapMyDay · client/src/hooks/useStreak.js
// Loads the last year of days for the streak and the stamps. And the switch that hides both.
// UI-12, UI-15 · docs/design/UI-12-streaks-and-stamps.md

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTrends } from '../api/analytics';
import { useAuth } from '../context/AuthContext';
import { stampsOf, streakOf, withToday } from '../utils/streak';
import { readJson, removeKey, userKey, writeJson } from '../utils/storage';

const HISTORY_DAYS = 365; // the most the server gives

// [shown, setShown]. Kept in this browser, for each user. On until the user switches it off.
export const useStreakShown = () => {
  const { user } = useAuth();
  const key = userKey(user.id, 'streak-hidden');
  const [shown, setShown] = useState(() => readJson(key) !== true);
  const change = useCallback(
    (on) => {
      setShown(on);
      if (on) removeKey(key);
      else writeJson(key, true);
    },
    [key],
  );
  return [shown, change];
};

// { streak, stamps }. undefined while loading: a page can keep its place then, so nothing jumps.
// null when switched off, or when the days cannot be loaded. It is an extra, so a page simply leaves it
// out then, without an error.
// live: { total, completed } of today as the page shows it, so the streak follows Complete and Undo
// at once. Without it, today is what the server says.
export default function useStreak(today, live = null) {
  const [shown] = useStreakShown();
  const [rows, setRows] = useState(undefined);

  useEffect(() => {
    if (!shown) return undefined;
    let active = true; // an answer that comes after the page is closed, or for yesterday, is dropped
    const load = () =>
      getTrends(HISTORY_DAYS)
        .then((report) => active && setRows(report.days))
        .catch(() => active && setRows((old) => old ?? null));
    load();
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [shown, today]);

  const total = live?.total;
  const completed = live?.completed;
  return useMemo(() => {
    if (!shown) return null;
    if (!rows) return rows;
    const days = total === undefined ? rows : withToday(rows, { date: today, total, completed });
    return { streak: streakOf(days, today), stamps: stampsOf(days, today) };
  }, [shown, rows, today, total, completed]);
}
