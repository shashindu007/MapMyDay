// MapMyDay · client/src/components/common/ChartTable.jsx
// The numbers of a chart as a table, closed until it is asked for.
// Steps 4.5, UI-13 · Week 4 · docs/design/UI-13-wallet.md

// In its own file, so a page that draws its bars with HTML does not have to load Chart.js.
// columns: the headings. rows: lists of text; the first cell is the name of the row.
export default function ChartTable({ columns, rows }) {
  return (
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
  );
}
