// MapMyDay · client/src/components/course/PunchCard.jsx
// Today's card: one box for each item of the day, punched when the item is done.
// UI-05 · docs/design/UI-05-today-as-a-course.md

import { punchPattern } from '../../utils/course';

// stops: [{ item, state }], in the order of the boxes. freshKey: the item finished a moment ago.
export default function PunchCard({ stops, done, freshKey }) {
  const total = stops.length;
  return (
    <section className="punch-card" aria-labelledby="punch-title">
      <h2 id="punch-title" className="panel-title">
        Today&apos;s card
      </h2>
      {/* aria-live: a screen reader hears "4 of 8 done" change without hunting for it. */}
      <p className="punch-count" aria-live="polite">
        <strong>{done}</strong> of {total} done
      </p>
      {/* The boxes show the same number to the eye. */}
      <ol className="punch-boxes" aria-hidden="true">
        {stops.map(({ item, state }, i) => (
          <li key={item.key} className={`punch-box is-${state} ${item.key === freshKey ? 'is-fresh' : ''}`}>
            <span className="punch-number">{i + 1}</span>
            {state === 'done' && (
              <span className="punch-pins">
                {punchPattern(i + 1).map((pin, p) => (
                  <i key={p} className={pin ? 'on' : undefined} />
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
      {done === total && <span className="stamp">All done</span>}
    </section>
  );
}
