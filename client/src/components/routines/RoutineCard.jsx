// MapMyDay · client/src/components/routines/RoutineCard.jsx
// One routine: its loop, the days it runs, and all its steps.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { DAY_NAMES } from '../../api/routines';
import { recurrenceWords, runDays } from '../../utils/routines';
import Button from '../common/Button';
import RoutineLoop from './RoutineLoop';

const timeWords = ({ start_time, end_time }) => [start_time, end_time].filter(Boolean).join('–');

export default function RoutineCard({ routine, onToggle, onEdit, onDelete }) {
  return (
    <li className="routine-card">
      <RoutineLoop routine={routine} />
      <div className="routine-body">
        {/* h2: right under the page's h1 (Step 5.8: an h3 here skipped a level, and a screen
            reader's list of headings then looks like something is missing). */}
        <h2 className="task-title">
          {routine.name}{' '}
          {!routine.is_active && <span className="badge routine-off">Off</span>}
        </h2>
        <p className="routine-when">
          {/* Two S and two T: the place in the row says which day, and the words beside it do too. */}
          <span className="routine-marks" aria-hidden="true">
            {runDays(routine.recurrence).map((runs, day) => (
              <span key={DAY_NAMES[day]} className={runs ? 'on' : undefined}>
                {DAY_NAMES[day][0]}
              </span>
            ))}
          </span>
          {recurrenceWords(routine.recurrence)}
        </p>
        {routine.description && <p className="task-description">{routine.description}</p>}
        {routine.items.length === 0 ? (
          <p className="page-note">No steps yet. Press Edit to add the first one.</p>
        ) : (
          <ol className="routine-steps">
            {routine.items.map((item) => (
              <li key={item.id}>
                {item.start_time && <span className="task-time">{timeWords(item)} </span>}
                {item.title}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="task-actions">
        <Button variant="secondary" onClick={onToggle}>
          {routine.is_active ? 'Turn off' : 'Turn on'}
        </Button>
        <Button variant="secondary" onClick={onEdit}>
          Edit
        </Button>
        <Button variant="quiet" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </li>
  );
}
