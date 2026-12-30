// MapMyDay · client/src/components/common/ChartCard.jsx
// One chart in a card: a title that says the result, an empty state, the chart, and the same numbers as a table.
// Steps 4.5, 5.8, UI-01, UI-14 · Weeks 4, 5 · docs/FILE-STRUCTURE.md

import { cloneElement, isValidElement } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import ChartTable from './ChartTable';

// Chart.js is split into parts, so only what we use ends up in the app. Registered once, here,
// because every chart is drawn inside a ChartCard. No Legend: a chart shows one thing, and its text says what.
ChartJS.register(BarElement, CategoryScale, LinearScale, LineElement, PointElement, Tooltip);

// The page's own font, and a short animation. For someone who switched movement off in their system
// settings, a chart is there at once: the CSS rule in base.css does not reach what a canvas draws.
ChartJS.defaults.font.family = "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif";
ChartJS.defaults.font.size = 13;
ChartJS.defaults.animation.duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500;

// props:
//   title      the plain heading, such as "When you finish things"
//   result     what the chart shows, in one sentence (utils/insights.js). It takes the place of the title.
//              null: there is no clear result, so the plain title stays
//   about      what is drawn and how to read it. Always there, because a result does not say that
//   note       something to know about these numbers (today is not over yet)
//   wide       the card takes the whole row
//   empty      true when there is nothing to show: a sentence instead of an empty box
//   emptyText  that sentence
//   summary    one sentence that says what the chart shows, for screen readers
//   columns    the table's headings;  rows: the table's rows (lists of text)
//   children   the chart itself (<Line>, <Bar>), or a <BarList>, which needs no summary
export default function ChartCard({ title, result, about, note, wide = false, empty, emptyText = 'No data yet.', summary, columns, rows, children }) {
  return (
    <section className={`card chart-card${wide ? ' chart-wide' : ''}`}>
      <h2 className="chart-title">{(!empty && result) || title}</h2>
      {empty ? (
        <p className="chart-empty">{emptyText}</p>
      ) : (
        <>
          <p className="chart-about">{about}</p>
          {/* A screen reader cannot read a canvas. A label gives it one sentence, and the table
              below gives every number. Step 5.8: react-chartjs-2 already makes its <canvas>
              role="img", so the label goes on the canvas itself (cloneElement adds it to the chart
              element passed in). Before, the box said "image" and the canvas inside was an image
              with no name at all. */}
          {summary ? <div className="chart-box">{isValidElement(children) ? cloneElement(children, { 'aria-label': summary }) : children}</div> : children}
          {note && <p className="chart-note">{note}</p>}
          <ChartTable columns={columns} rows={rows} />
        </>
      )}
    </section>
  );
}

// A small number tile: "71% · Completed".
export function StatTile({ label, value, note }) {
  return (
    <div className="card stat-tile">
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
      {note && <p className="stat-note">{note}</p>}
    </div>
  );
}
