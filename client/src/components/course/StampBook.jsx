// MapMyDay · client/src/components/course/StampBook.jsx
// The streak, and a stamp for every day of the last 12 weeks with everything done.
// UI-12 · docs/design/UI-12-streaks-and-stamps.md

import { useState } from 'react';
import { countWords, formatDay, shortDay } from '../../utils/dates';
import Button from '../common/Button';
import Stamp from './Stamp';
import StreakLine from './StreakLine';

const FIRST = 14; // about two weeks; the rest after a press

// Only the stamps that were earned. Empty places would show what is missing, and this book is
// there to show what was done.
export default function StampBook({ streak, stamps }) {
  const [all, setAll] = useState(false);
  const shown = all ? stamps : stamps.slice(0, FIRST);
  return (
    <section className="card stamp-book" aria-labelledby="stamps-title">
      <StreakLine streak={streak} />
      <h2 id="stamps-title">Stamp book</h2>
      <p className="page-note">
        {stamps.length === 0
          ? 'Finish everything you planned for a day, and its stamp goes in here. Every day has its own map.'
          : `${countWords(stamps.length, 'stamp')} in the last 12 weeks, one for each day with everything done.`}
      </p>
      {stamps.length > 0 && (
        <ul id="stamps" className="stamps">
          {shown.map(({ date, total }) => (
            <li key={date}>
              <Stamp date={date} stops={total} />
              <span aria-hidden="true">{shortDay(date)}</span>
              <span className="visually-hidden">
                {formatDay(date)}, {total} done
              </span>
            </li>
          ))}
        </ul>
      )}
      {stamps.length > FIRST && (
        <Button variant="quiet" aria-expanded={all} aria-controls="stamps" onClick={() => setAll(!all)}>
          {all ? 'Show fewer stamps' : `Show all ${stamps.length} stamps`}
        </Button>
      )}
    </section>
  );
}
