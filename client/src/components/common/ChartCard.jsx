// MapMyDay · client/src/components/common/ChartCard.jsx
// One chart in a card: a title, an empty state, the chart, and the same numbers as a table.
// Steps 4.5, 5.8, UI-01 · Weeks 4, 5 · docs/FILE-STRUCTURE.md

import { cloneElement, isValidElement } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

// Chart.js is split into parts, so only what we use ends up in the app. Registered once, here,
// because every chart is drawn inside a ChartCard.
ChartJS.register(ArcElement, BarElement, CategoryScale, Legend, LinearScale, LineElement, PointElement, Tooltip);

// The page's own font, and a short animation. For someone who switched movement off in their system
// settings, a chart is there at once: the CSS rule in base.css does not reach what a canvas draws.
ChartJS.defaults.font.family = "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif";
ChartJS.defaults.font.size = 13;
ChartJS.defaults.animation.duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500;

// props:
//   title      the heading
//   empty      true when there is nothing to show: a sentence instead of an empty box
//   emptyText  that sentence
//   summary    one sentence that says what the chart shows, for screen readers
//   columns    the table's headings;  rows: the table's rows (lists of text)
//   children   the chart itself (<Line>, <Bar>, <Pie>)
export default function ChartCard({ title, empty, emptyText = 'No data yet.', summary, columns, rows, children }) {
  return (
    <section className="card chart-card">
      <h2 className="chart-title">{title}</h2>
      {empty ? (
        <p className="chart-empty">{emptyText}</p>
      ) : (
        <>
          {/* A screen reader cannot read a canvas. A label gives it one sentence, and the table
              below gives every number. Step 5.8: react-chartjs-2 already makes its <canvas>
              role="img", so the label goes on the canvas itself (cloneElement adds it to the chart
              element passed in). Before, the box said "image" and the canvas inside was an image
              with no name at all. */}
          <div className="chart-box">{isValidElement(children) ? cloneElement(children, { 'aria-label': summary }) : children}</div>
          <details className="chart-table">
            <summary>Show as a table</summary>
            <table>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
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
