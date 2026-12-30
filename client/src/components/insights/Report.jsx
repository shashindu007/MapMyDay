// MapMyDay · client/src/components/insights/Report.jsx
// Loads the numbers of one Insights tab, and shows them with the number of days they really are for.
// UI-14 · docs/design/UI-14-insights.md

import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '../common/Button';
import Spinner from '../common/Spinner';

// props:
//   load      (days) => a promise of the numbers. It must be the same function on every render
//   days      the number of days that was chosen
//   children  (data, shownDays) => the page. shownDays belongs to data: while 90 days are loading, the
//             page still shows 30 days, and it must not say 90
export default function Report({ load, days, children }) {
  const [shown, setShown] = useState(null); // { data, days }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const retried = useRef(false);

  // Only the newest request may change the page: a slow answer for 90 days must not come in later and
  // take the place of the 7 days that were chosen after it.
  const run = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const data = await load(days);
      if (request !== latest.current) return;
      setShown({ data, days });
      setError('');
    } catch (err) {
      if (request === latest.current) setError(err.message);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [load, days]);

  useEffect(() => {
    run();
    return () => {
      latest.current += 1; // the page is gone, or other days were chosen
    };
  }, [run]);

  // "Try again" worked, so the button is gone. The focus goes to the open tab, just above the numbers.
  useEffect(() => {
    if (!retried.current || error || loading) return;
    retried.current = false;
    document.querySelector('.page-tab[aria-current]')?.focus();
  }, [error, loading]);

  if (error) {
    return (
      <div className="card tasks-empty">
        <p className="form-error" role="alert">
          {error}
        </p>
        <Button
          variant="secondary"
          aria-disabled={loading}
          onClick={() => {
            if (loading) return;
            retried.current = true;
            run();
          }}
        >
          {loading ? 'Trying…' : 'Try again'}
        </Button>
      </div>
    );
  }
  if (!shown) return <Spinner label="Loading your numbers…" />;
  return (
    <>
      <p className="visually-hidden" role="status">
        {loading ? `Loading the last ${days} days…` : `Showing the last ${shown.days} days`}
      </p>
      <div className="report" aria-busy={loading}>
        {children(shown.data, shown.days)}
      </div>
    </>
  );
}
