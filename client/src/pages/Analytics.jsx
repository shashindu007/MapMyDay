// MapMyDay · client/src/pages/Analytics.jsx
// The Plans tab of Insights: all-time numbers, the plans per day, the best hours, planned and spent time.
// Steps 4.5, UI-14, UI-15 · Week 4 · docs/design/UI-14-insights.md

import { Bar, Line } from 'react-chartjs-2';
import { Link, useOutletContext } from 'react-router-dom';
import { getSummary, getTimeManagement, getTrends } from '../api/analytics';
import BarList from '../components/common/BarList';
import ChartCard, { StatTile } from '../components/common/ChartCard';
import EmptyState from '../components/common/EmptyState';
import Report from '../components/insights/Report';
import useChartColors, { baseOptions } from '../hooks/useChartColors';
import { countWords, formatMinutes, shortDay } from '../utils/dates';
import { categoryResult, completionResult, drawnDays, hoursResult, isAlone, linePoints } from '../utils/insights';

const MOST_ROWS = 8; // categories with bars; the table has all of them
const hourLabel = (hour) => `${String(hour).padStart(2, '0')}:00`;

const load = async (days) => {
  const [summary, trends, time] = await Promise.all([getSummary(), getTrends(days), getTimeManagement(days)]);
  return { summary, trends, time };
};

function Plans({ data: { summary, trends, time }, days }) {
  const colors = useChartColors();
  const today = trends.to;
  const all = trends.days;

  const drawn = drawnDays(all, today);
  const points = linePoints(all, today);
  // The day is not over: it is in the table and in this note, but not in the line.
  const now = all.at(-1);
  const isOpen = now.total > 0 && !drawn.includes(now);
  const soFar = `Today is not over yet: ${now.completed} of ${now.total} done so far.`;

  const finished = time.by_hour.filter((h) => h.completed > 0);
  const categories = time.by_category;
  const withTime = categories.filter((c) => c.planned_minutes > 0 || c.actual_minutes > 0);
  const more = withTime.length - MOST_ROWS;

  // A new account: one next step says more than four zeros and three empty charts.
  if (summary.total === 0) {
    return (
      <EmptyState seed="plans" title="No plans to count yet" text="Plan a day and finish something. Then you see here how your plans go.">
        <Link className="btn btn-primary" to="/today">
          Open Today
        </Link>
      </EmptyState>
    );
  }

  return (
    <>
      <h2 className="chart-section">All time</h2>
      <div className="stat-grid">
        {/* 0% of nothing is not a bad result: it is no result yet. */}
        <StatTile label="Completed" value={summary.total > 0 ? `${summary.completion_rate}%` : '—'} note={summary.total > 0 ? `${summary.completed} of ${countWords(summary.total, 'item')}` : 'Nothing planned yet'} />
        <StatTile label="Time planned" value={formatMinutes(summary.scheduled_minutes)} />
        <StatTile label="Time spent" value={formatMinutes(summary.spent_minutes)} />
        <StatTile label="Focus time" value={formatMinutes(summary.focus_minutes)} note={countWords(summary.focus_sessions, 'session')} />
      </div>

      <h2 className="chart-section">The last {days} days</h2>
      <div className="chart-grid">
        <ChartCard
          wide
          title="Completion per day"
          result={completionResult(all, today)}
          about="How much of each day's plan you finished. A day without a plan is a gap."
          note={isOpen ? soFar : null}
          empty={drawn.length === 0}
          emptyText={isOpen ? `${soFar} The first day shows here when it is over.` : `No data yet. Nothing was planned in the last ${days} days.`}
          summary={`Line chart of the ${countWords(drawn.length, 'day')} with a plan, in percent.`}
          columns={['Day', 'Completed', 'Items', 'Percent']}
          rows={all.filter((d) => d.total > 0).map((d) => [shortDay(d.date), d.completed, d.total, d === now && isOpen ? 'Not over yet' : `${d.completion_rate}%`])}
        >
          <Line
            data={{
              labels: all.map((d) => shortDay(d.date)),
              datasets: [
                {
                  data: points,
                  borderColor: colors.plan,
                  backgroundColor: colors.plan,
                  // No curve: a curve goes under 0% and over 100% between two days.
                  tension: 0,
                  // With 90 days, a dot on every day is too much. Only a day on its own needs one.
                  pointRadius: ({ dataIndex: i }) => (days <= 30 || isAlone(points, i) ? 3 : 0),
                },
              ],
            }}
            options={baseOptions(colors, { unit: (value) => `${value}%`, max: 100, step: 25 })}
          />
        </ChartCard>

        <ChartCard
          title="When you finish things"
          result={hoursResult(time.by_hour)}
          about="How many things you finished in each hour of the day."
          empty={finished.length === 0}
          emptyText="No data yet. Finish a task to see your best hours."
          summary={`Bar chart by hour of the day, ${countWords(finished.length, 'hour')} with something finished.`}
          columns={['Hour', 'Finished']}
          rows={finished.map((h) => [hourLabel(h.hour), h.completed])}
        >
          <Bar
            data={{
              labels: time.by_hour.map((h) => hourLabel(h.hour)),
              datasets: [{ data: time.by_hour.map((h) => h.completed), backgroundColor: colors.plan }],
            }}
            options={baseOptions(colors)}
          />
        </ChartCard>

        <ChartCard
          title="Time planned and spent"
          result={categoryResult(categories)}
          about="For each category, the time you planned and the time you spent."
          note={more > 0 ? `${more} more in the table.` : null}
          empty={withTime.length === 0}
          emptyText="No data yet. Plan something with a category."
          columns={['Category', 'Items', 'Time planned', 'Time spent']}
          rows={categories.map((c) => [c.category, c.items, formatMinutes(c.planned_minutes), formatMinutes(c.actual_minutes)])}
        >
          <BarList
            rows={withTime.slice(0, MOST_ROWS).map((c) => ({
              key: c.category,
              name: c.category,
              value: (
                <>
                  <span className="bar-part">
                    <i className="bar-key is-planned" aria-hidden="true" />
                    {formatMinutes(c.planned_minutes)} planned
                  </span>{' '}
                  <span className="bar-part">
                    <i className="bar-key is-spent" aria-hidden="true" />
                    {formatMinutes(c.actual_minutes)} spent
                  </span>
                </>
              ),
              bars: [
                { size: c.planned_minutes, color: 'var(--chart-1)' },
                { size: c.actual_minutes, color: 'var(--chart-2)' },
              ],
            }))}
          />
        </ChartCard>
      </div>
    </>
  );
}

export default function Analytics() {
  const chosen = useOutletContext(); // from Insights.jsx
  return (
    <Report load={load} days={chosen}>
      {(data, days) => <Plans data={data} days={days} />}
    </Report>
  );
}
