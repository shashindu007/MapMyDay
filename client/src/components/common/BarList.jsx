// MapMyDay · client/src/components/common/BarList.jsx
// Amounts as a list of bars: a name, the amount in words, and one or two bars under them.
// UI-13, UI-14 · docs/design/UI-14-insights.md

// rows: [{ key, name, value, bars: [{ size, color }] }]. value: the amount in words (text or elements).
// The longest bar of all rows fills the width. The bars are only for the eye: the words say the same,
// so this is a plain list that can be read out, and it fits on a phone, also with long names.
export default function BarList({ rows }) {
  const biggest = Math.max(0, ...rows.flatMap((row) => row.bars.map((bar) => bar.size)));
  return (
    <ul className="bar-list">
      {rows.map((row) => (
        <li key={row.key}>
          <span className="bar-name">{row.name}</span>
          <span className="bar-value">{row.value}</span>
          <span className={row.bars.length > 1 ? 'bar-track is-pair' : 'bar-track'} aria-hidden="true">
            {row.bars.map((bar, i) => bar.size > 0 && <i key={i} style={{ width: `${(bar.size * 100) / biggest}%`, background: bar.color }} />)}
          </span>
        </li>
      ))}
    </ul>
  );
}
