// MapMyDay · client/src/pages/Analytics.jsx
// Summary numbers, trend line, time-management charts.
// Step 4.5 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Link } from 'react-router-dom';
import { getSummary, getTimeManagement, getTrends } from '../api/analytics';
import Button from '../components/common/Button';
import ChartCard, { StatTile } from '../components/common/ChartCard';
import Spinner from '../components/common/Spinner';
import useChartColors, { baseOptions } from '../hooks/useChartColors';
import { countWords, formatMinutes, shortDay } from '../utils/dates';

const RANGES = [7, 30, 90];
const hourLabel = (hour) => `${String(hour).padStart(2, '0')}:00`;

export default function Analytics() {
  const colors = useChartColors();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null); // { summary, trends, time }
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      const [summary, trends, time] = await Promise.all([getSummary(), getTrends(days), getTimeManagement(days)]);
      setData({ summary, trends, time });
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
        <h1>Insights</h1>
        <p className="page-note">
          How your plans went. <Link to="/focus-metrics">See your focus metrics</Link>
        </p>
      </div>
      <div className="field chart-range">
        <label htmlFor="analytics-days" className="field-label">
          Show the last
        </label>
        <select id="analytics-days" className="field-input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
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
  if (!data) return <Spinner label="Loading your insights…" />;

  const { summary, trends, time } = data;
  const trendDays = trends.days;
  const hasTrend = trends.totals.total > 0;
  const finished = time.by_hour.filter((h) => h.completed > 0);
  const busiest = finished.reduce((top, h) => (h.completed > (top?.completed ?? 0) ? h : top), null);
  const categories = time.by_category;
  const percentOptions = baseOptions(colors);
  percentOptions.scales.y.max = 100; // a percent never goes above 100

  return (
    <section className="page">
      {head}

      <h2 className="chart-section">All time</h2>
      <div className="stat-grid">
        <StatTile label="Completed" value={`${summary.completion_rate}%`} note={`${summary.completed} of ${summary.total} items`} />
        <StatTile label="Planned" value={formatMinutes(summary.scheduled_minutes)} />
        <StatTile label="Spent" value={formatMinutes(summary.spent_minutes)} />
        <StatTile label="Focus" value={formatMinutes(summary.focus_minutes)} note={countWords(summary.focus_sessions, 'session')} />
      </div>

      <h2 className="chart-section">The last {days} days</h2>
      <div className="chart-grid">
        <ChartCard
          title="Completion per day"
          empty={!hasTrend}
          emptyText={`No data yet. Nothing was planned in the last ${days} days.`}
          summary={`Line chart. ${trends.totals.completion_rate}% of ${trends.totals.total} items were completed in the last ${days} days.`}
          columns={['Day', 'Completed', 'Items', 'Percent']}
          rows={trendDays.filter((d) => d.total > 0).map((d) => [shortDay(d.date), d.completed, d.total, `${d.completion_rate}%`])}
        >
          <Line
            data={{
              labels: trendDays.map((d) => shortDay(d.date)),
              datasets: [
                {
                  label: 'Completed (%)',
                  data: trendDays.map((d) => d.completion_rate),
                  borderColor: colors.series[0],
                  backgroundColor: colors.series[0],
                  tension: 0.25,
                  pointRadius: days > 30 ? 0 : 3,
                },
              ],
            }}
            options={percentOptions}
          />
        </ChartCard>

        <ChartCard
          title="When you finish things"
          empty={finished.length === 0}
          emptyText="No data yet. Finish a task to see your best hours."
          summary={busiest ? `Bar chart by hour of the day. Most items were finished at ${hourLabel(busiest.hour)}.` : ''}
          columns={['Hour', 'Finished']}
          rows={finished.map((h) => [hourLabel(h.hour), h.completed])}
        >
          <Bar
            data={{
              labels: time.by_hour.map((h) => hourLabel(h.hour)),
              datasets: [{ label: 'Items finished', data: time.by_hour.map((h) => h.completed), backgroundColor: colors.series[2] }],
            }}
            options={baseOptions(colors)}
          />
        </ChartCard>

        <ChartCard
          title="Planned and actual minutes, by category"
          empty={categories.length === 0}
          emptyText="No data yet. Plan something with a category."
          summary={`Bar chart with ${categories.length} categories, planned minutes next to actual minutes.`}
          columns={['Category', 'Items', 'Planned', 'Actual']}
          rows={categories.map((c) => [c.category, c.items, formatMinutes(c.planned_minutes), formatMinutes(c.actual_minutes)])}
        >
          <Bar
            data={{
              labels: categories.map((c) => c.category),
              datasets: [
                { label: 'Planned (min)', data: categories.map((c) => c.planned_minutes), backgroundColor: colors.series[0] },
                { label: 'Actual (min)', data: categories.map((c) => c.actual_minutes), backgroundColor: colors.series[1] },
              ],
            }}
            options={baseOptions(colors)}
          />
        </ChartCard>
      </div>
    </section>
  );
}
