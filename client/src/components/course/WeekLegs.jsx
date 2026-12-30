// MapMyDay · client/src/components/course/WeekLegs.jsx
// The week as seven legs of one route. Each day is a button that opens the day below.
// UI-08 · docs/design/UI-08-week-and-recap.md

import { formatDay, weekdayName } from '../../utils/dates';
import { dayWords } from '../../utils/recap';
import Checkpoint from './Checkpoint';

// The shape of a day's mark. The words under it say the same.
const markOf = ({ date, total, done }, today) => {
  if (total > 0 && done === total) return 'done';
  if (date === today) return 'now';
  if (total === 0) return 'rest';
  return date > today ? 'later' : 'part';
};

// days: seven of { date, total, done }, Sunday first. open: the date that is shown below.
export default function WeekLegs({ days, today, open, onOpen }) {
  return (
    <ol className="legs">
      {days.map((day, i) => {
        const isToday = day.date === today;
        const [number, ...rest] = dayWords(day, today).split(/(?= (?:done|planned)$)/); // '3 of 4', ' done'
        return (
          <li key={day.date} className={day.date > today ? 'leg is-later' : 'leg'}>
            <button type="button" aria-pressed={day.date === open} onClick={() => onOpen(day.date)}>
              <span className={isToday ? 'leg-name is-today' : 'leg-name'} aria-hidden="true">
                {isToday ? 'Today' : weekdayName(day.date, 'short')}
              </span>
              <span className="visually-hidden">
                {isToday && 'Today, '}
                {formatDay(day.date)}:{' '}
              </span>
              <Checkpoint state={markOf(day, today)} number={markOf(day, today) === 'done' ? i + 1 : Number(day.date.slice(8))} share={day.total ? day.done / day.total : 0} />
              <span className="leg-words">
                {number}
                <span className="leg-word">{rest}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
