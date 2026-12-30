// MapMyDay · client/src/pages/Insights.jsx
// The frame of the Insights page: the title, the tabs Plans and Focus, and how many days the charts show.
// UI-14, UI-15 · docs/design/UI-14-insights.md

import { Suspense, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import PageGuard from '../components/common/PageGuard';
import { ReportFrame } from '../components/insights/Report';

const RANGES = [7, 14, 30, 90];
// The tabs are links, because each one has its own address: a refresh, a bookmark and the Back button
// work, and NavLink marks the open one (aria-current). RouteFocus leaves the focus on them.
const TABS = [
  { to: '/analytics', name: 'Plans', about: 'How your plans went.' },
  { to: '/focus-metrics', name: 'Focus', about: 'Your focus time.' },
];

export default function Insights() {
  const { pathname } = useLocation();
  // Kept here, so it stays the same when the other tab is opened.
  const [days, setDays] = useState(30);

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>Insights</h1>
          <p className="page-note">{TABS.find((tab) => tab.to === pathname)?.about}</p>
        </div>
        <div className="field chart-range">
          <label htmlFor="insights-days" className="field-label">
            Show the last
          </label>
          <select id="insights-days" className="field-input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {RANGES.map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </div>
      </div>
      <nav className="page-tabs" aria-label="Insights">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className="page-tab">
            {tab.name}
          </NavLink>
        ))}
      </nav>
      {/* The charts are loaded when they are needed. The title and the tabs are here at once. */}
      <PageGuard inPage>
        <Suspense fallback={<ReportFrame days={days} />}>
          <Outlet context={days} />
        </Suspense>
      </PageGuard>
    </section>
  );
}
