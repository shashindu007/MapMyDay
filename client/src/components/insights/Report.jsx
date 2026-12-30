// MapMyDay · client/src/components/insights/Report.jsx
// Loads the numbers of one Insights tab, and shows them with the number of days they really are for.
// UI-14, UI-15 · docs/design/UI-14-insights.md

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import LoadError from '../common/LoadError';
import Spinner, { Blank } from '../common/Spinner';

// The frame of the open tab while its charts or its numbers are on their way.
export function ReportFrame({ days }) {
  const isPlans = useLocation().pathname === '/analytics';
  return (
    <Spinner label="Loading your numbers…">
      <h2 className="chart-section">{isPlans ? 'All time' : `The last ${days} days`}</h2>
      <div className="stat-grid">
        {(isPlans ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]).map((n) => (
          <Blank key={n} rem={6.5} />
        ))}
      </div>
      {isPlans && <h2 className="chart-section">The last {days} days</h2>}
      <div className="chart-grid">
        <Blank rem={25} className="chart-wide" />
        <Blank rem={25} />
        <Blank rem={25} />
      </div>
    </Spinner>
  );
}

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

  const problem = error && <LoadError what={`The last ${days} days`} error={error} onRetry={run} />;
  if (!shown) return problem || <ReportFrame days={days} />;
  // Numbers that are there already stay, under the error: their own title says for how many days they are.
  return (
    <>
      {problem}
      <p className="visually-hidden" role="status">
        {loading ? `Loading the last ${days} days…` : `Showing the last ${shown.days} days`}
      </p>
      <div className="report" aria-busy={loading}>
        {children(shown.data, shown.days)}
      </div>
    </>
  );
}
