// MapMyDay · client/src/components/course/DayPlan.jsx
// The plan of one day as a list: time, title and how it went. Used by Week and Calendar.
// UI-07, UI-08 · docs/design/UI-07-calendar.md

import { countWords } from '../../utils/dates';
import { minutesToTime } from '../../utils/dayItems';

const NO_TIME = '—';

// The word on a row. Nothing for a plan that is still to come: every row would say the same.
const wordFor = (status, isOver) => {
  if (status === 'completed') return 'Done';
  if (status === 'skipped') return 'Skipped';
  if (status === 'missed' || status === 'cancelled') return 'Missed';
  return isOver ? 'Open' : null;
};

function Row({ time = NO_TIME, title, word, isDone }) {
  return (
    <li className={isDone ? 'plan-row done' : 'plan-row'}>
      <span className="task-time">{time}</span>
      <span className="task-title">{title}</span>
      {word && <span className={isDone ? 'badge badge-completed' : 'badge'}>{word}</span>}
    </li>
  );
}

// day: from dayOf() in utils/dayItems.js. items: only these, if not everything should be listed.
export default function DayPlan({ day, today, items = day.items }) {
  const { steps, planned } = day;
  return (
    <ul className="plan-list">
      {items.map((item) => (
        <Row
          key={item.key}
          time={item.startMinutes === null ? undefined : minutesToTime(item.startMinutes)}
          title={item.title}
          word={wordFor(item.status, day.date < today)}
          isDone={item.status === 'completed'}
        />
      ))}
      {planned.map((routine) => (
        <Row
          key={routine.id}
          title={
            <>
              {routine.name} <span className="task-group-date">{countWords(routine.items.length, 'step')}</span>
            </>
          }
          word="Routine"
        />
      ))}
      {steps.total > 0 && (
        <Row
          title={`${countWords(steps.total, 'routine step')} without a time`}
          word={steps.done > 0 ? `${steps.done} done` : 'Open'}
          isDone={steps.done === steps.total}
        />
      )}
    </ul>
  );
}
