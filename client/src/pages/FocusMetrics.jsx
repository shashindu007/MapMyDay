// MapMyDay · client/src/pages/FocusMetrics.jsx
// The Focus tab of Insights: focus time today, per day, per week and by category.
// Steps 4.5, UI-14, UI-15 · Week 4 · docs/design/UI-14-insights.md

import { Bar } from 'react-chartjs-2';
import { Link, useOutletContext } from 'react-router-dom';
import { getFocusInsights } from '../api/analytics';
import BarList from '../components/common/BarList';
import ChartCard, { StatTile } from '../components/common/ChartCard';
import EmptyState from '../components/common/EmptyState';
import Report from '../components/insights/Report';
import useChartColors, { minuteOptions } from '../hooks/useChartColors';
import { countWords, formatMinutes, shortDay } from '../utils/dates';
import { focusCategoryResult, focusDayResult, focusWeekResult, hasFocusHabit } from '../utils/insights';

const MOST_ROWS = 8; // categories with bars; the table has all of them

function Focus({ data, days }) {
  const colors = useChartColors();
  const { totals, daily, weekly, by_category: categories, best_day: best } = data;
  // After one or two days of focus, the average is a few minutes, and every day is "above" it.
  const isGoodDay = hasFocusHabit(daily) && data.today_minutes > data.average_minutes;
  const more = categories.length - MOST_ROWS;
  const bars = (minutes) => [{ data: minutes, backgroundColor: colors.focus, maxBarThickness: 48 }];

  // One next step says more than five zeros and three empty charts.
  if (totals.sessions === 0) {
    return (
      <EmptyState seed="focus" title={`No focus time in the last ${days} days`} text="Start the timer on Today, and every session is added here.">
        <Link className="btn btn-primary" to="/today">
          Open Today
        </Link>
      </EmptyState>
    );
  }

  return (
    <>
      <h2 className="chart-section">The last {days} days</h2>
      <div className="stat-grid">
        <StatTile label="Today" value={formatMinutes(data.today_minutes)} note={isGoodDay ? 'Above your average' : null} />
        <StatTile label="Daily average" value={formatMinutes(data.average_minutes)} note={`Over all ${days} days`} />
        <StatTile label="Best day" value={best ? formatMinutes(best.minutes) : '—'} note={best ? shortDay(best.date) : 'None yet'} />
        <StatTile label="Focus time" value={formatMinutes(totals.minutes)} note={countWords(totals.sessions, 'session')} />
        <StatTile label="Full sessions" value={`${totals.completed} of ${totals.sessions}`} note="Ran for the whole time" />
      </div>

      <div className="chart-grid">
        <ChartCard
          wide
          title="Focus per day"
          result={focusDayResult(daily)}
          about="Your focus time on each day."
          summary={`Bar chart of the focus time per day, ${formatMinutes(totals.minutes)} in ${days} days.`}
          columns={['Day', 'Focus time', 'Sessions']}
          rows={daily.filter((d) => d.sessions > 0).map((d) => [shortDay(d.date), formatMinutes(d.minutes), d.sessions])}
        >
          <Bar
            data={{ labels: daily.map((d) => shortDay(d.date)), datasets: bars(daily.map((d) => d.minutes)) }}
            options={minuteOptions(colors, daily.map((d) => d.minutes))}
          />
        </ChartCard>

        <ChartCard
          title="Focus per week"
          result={focusWeekResult(weekly)}
          about="Whole weeks, from the Sunday on the label to Saturday. The last one is this week so far."
          summary={`Bar chart of the focus time per week, for ${countWords(weekly.length, 'week')}.`}
          columns={['Week from', 'Focus time', 'Sessions']}
          rows={weekly.map((w) => [shortDay(w.week_start), formatMinutes(w.minutes), w.sessions])}
        >
          <Bar
            data={{ labels: weekly.map((w) => shortDay(w.week_start)), datasets: bars(weekly.map((w) => w.minutes)) }}
            options={minuteOptions(colors, weekly.map((w) => w.minutes))}
          />
        </ChartCard>

        <ChartCard
          title="Focus by category"
          result={focusCategoryResult(categories)}
          about="What you focused on, the most time first."
          note={more > 0 ? `${more} more in the table.` : null}
          columns={['Category', 'Focus time', 'Sessions']}
          rows={categories.map((c) => [c.category, formatMinutes(c.minutes), c.sessions])}
        >
          <BarList
            rows={categories.slice(0, MOST_ROWS).map((c) => ({
              key: c.category,
              name: c.category,
              value: (
                <>
                  <strong>{formatMinutes(c.minutes)}</strong> {countWords(c.sessions, 'session')}
                </>
              ),
              bars: [{ size: c.minutes, color: 'var(--water)' }],
            }))}
          />
        </ChartCard>
      </div>
    </>
  );
}

export default function FocusMetrics() {
  const chosen = useOutletContext(); // from Insights.jsx
  return (
    <Report load={getFocusInsights} days={chosen}>
      {(data, days) => <Focus data={data} days={days} />}
    </Report>
  );
}
