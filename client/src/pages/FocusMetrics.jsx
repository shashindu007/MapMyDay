// MapMyDay · client/src/pages/FocusMetrics.jsx
// Focus totals, charts and insights.
// Step 4.5 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';
import { Bar, Pie } from 'react-chartjs-2';
import { Link } from 'react-router-dom';
import { getFocusInsights } from '../api/analytics';
import Button from '../components/common/Button';
import ChartCard, { StatTile } from '../components/common/ChartCard';
import Spinner from '../components/common/Spinner';
import useChartColors, { baseOptions } from '../hooks/useChartColors';
import { countWords, formatMinutes, shortDay } from '../utils/dates';

const RANGES = [7, 14, 30];

export default function FocusMetrics() {
  const colors = useChartColors();
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setData(await getFocusInsights(days));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const head = (
    <div className="page-head">
      <div>
        <h1>Focus metrics</h1>
        <p className="page-note">
          Your focus sessions. <Link to="/analytics">Back to Insights</Link>
        </p>
      </div>
      <div className="field chart-range">
        <label htmlFor="focus-days" className="field-label">
          Show the last
        </label>
        <select id="focus-days" className="field-input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {RANGES.map((n) => (
            <option key={n} value={n}>
              {n} days
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  if (error) {
    return (
      <section className="page">
        {head}
        <div className="card tasks-empty">
          <p className="form-error" role="alert">
            {error}
          </p>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </div>
      </section>
    );
  }
  if (!data) return <Spinner label="Loading your focus metrics…" />;

  const { totals, daily, weekly, by_category: categories, best_day: best } = data;
  const none = totals.sessions === 0;
  const noData = `No data yet. Finish a focus session on Today to see it here.`;

  return (
    <section className="page">
      {head}

      <div className="stat-grid">
        <StatTile label="Today" value={formatMinutes(data.today_minutes)} />
        <StatTile label={`Daily average (${days} days)`} value={formatMinutes(data.average_minutes)} />
        <StatTile label="Best day" value={best ? formatMinutes(best.minutes) : '—'} note={best ? shortDay(best.date) : 'None yet'} />
        <StatTile label="Total focus" value={formatMinutes(totals.minutes)} note={countWords(totals.sessions, 'session')} />
        <StatTile label="Success rate" value={`${totals.success_rate}%`} note="Sessions run to the end" />
      </div>

      <section className="card focus-insights">
        <h2 className="chart-title">What your sessions say</h2>
        <ul>
          {data.insights.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <div className="chart-grid">
        <ChartCard
          title="Focus per day"
          empty={none}
          emptyText={noData}
          summary={`Bar chart of focus minutes per day. ${formatMinutes(totals.minutes)} in total over ${days} days.`}
          columns={['Day', 'Minutes', 'Sessions']}
          rows={daily.filter((d) => d.sessions > 0).map((d) => [shortDay(d.date), d.minutes, d.sessions])}
        >
          <Bar
            data={{
              labels: daily.map((d) => shortDay(d.date)),
              datasets: [{ label: 'Minutes', data: daily.map((d) => d.minutes), backgroundColor: colors.series[0] }],
            }}
            options={baseOptions(colors)}
          />
        </ChartCard>

        <ChartCard
          title="Focus per week"
          empty={none}
          emptyText={noData}
          summary={`Bar chart of focus minutes per week, for ${weekly.length} weeks.`}
          columns={['Week from', 'Minutes', 'Sessions']}
          rows={weekly.map((w) => [shortDay(w.week_start), w.minutes, w.sessions])}
        >
          <Bar
            data={{
              labels: weekly.map((w) => `From ${shortDay(w.week_start)}`),
              datasets: [{ label: 'Minutes', data: weekly.map((w) => w.minutes), backgroundColor: colors.series[4] }],
            }}
            options={baseOptions(colors)}
          />
        </ChartCard>

        <ChartCard
          title="Focus by category"
          empty={none}
          emptyText={noData}
          summary={categories[0] ? `Pie chart. The biggest part is ${categories[0].category} with ${formatMinutes(categories[0].minutes)}.` : ''}
          columns={['Category', 'Minutes', 'Sessions']}
          rows={categories.map((c) => [c.category, c.minutes, c.sessions])}
        >
          <Pie
            data={{
              labels: categories.map((c) => c.category),
              datasets: [
                {
                  data: categories.map((c) => c.minutes),
                  // More categories than colours: the colours repeat.
                  backgroundColor: categories.map((_, i) => colors.series[i % colors.series.length]),
                  borderColor: colors.surface,
                },
              ],
            }}
            options={baseOptions(colors, { scales: false })}
          />
        </ChartCard>
      </div>
    </section>
  );
}
