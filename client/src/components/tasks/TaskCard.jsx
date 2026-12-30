// MapMyDay · client/src/components/tasks/TaskCard.jsx
// One task with its buttons. The checkpoint in front is the button that completes it.
// Steps 2.8, 3.7, UI-09 · Weeks 2, 3 · docs/FILE-STRUCTURE.md

import { useState } from 'react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../api/tasks';
import { doneTime, fromWords, isLate, isOpen } from '../../utils/taskGroups';
import Button from '../common/Button';
import Icon from '../common/Icon';
import Checkpoint from '../course/Checkpoint';

// Every task keeps its own punch pattern: the end of its id never changes.
const patternNumber = (id) => (parseInt(id.slice(-4), 16) % 12) + 1;

// The on... functions come from the page, which talks to the TaskContext.
// fresh: it was finished a moment ago, so the punch is played.
export default function TaskCard({ task, today, timeZone, fresh, onComplete, onReopen, onMoveToToday, onDelete }) {
  // While a request is running the buttons are off, so a double click cannot send it twice.
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    try {
      await action(task);
    } finally {
      setBusy(false);
    }
  };

  const open = isOpen(task);
  const done = task.status === 'completed';
  const late = isLate(task, today);

  return (
    <li className={done ? 'task-card task-row done' : 'task-card task-row'}>
      {open ? (
        // Only a picture, so its name says what it does and for which task.
        <button type="button" id={`task-${task.id}`} className="task-check" title="Complete" aria-label={`Complete: ${task.title}`} disabled={busy} onClick={() => run(onComplete)}>
          <Checkpoint state="later" />
          <Icon name="check" size={18} />
        </button>
      ) : (
        <span className="task-check">
          <Checkpoint state={done ? 'done' : 'missed'} number={patternNumber(task.id)} fresh={fresh} />
        </span>
      )}

      <div className="task-body">
        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-description">{task.description}</p>}
        {/* Only what is special is shown: "Pending" or "Medium priority" on every card says nothing. */}
        <p className="task-meta">
          {late && <span className="task-late">{fromWords(task.scheduled_date, today)}</span>}
          {task.scheduled_time && <span className="task-time">{task.scheduled_time}</span>}
          {task.status !== 'pending' && (
            <span className={`badge badge-${task.status}`}>{done ? `Done ${doneTime(task, timeZone)}`.trim() : TASK_STATUSES[task.status]}</span>
          )}
          {task.priority !== 'medium' && <span className={`badge badge-${task.priority}`}>{task.priority === 'urgent' ? 'Urgent' : `${TASK_PRIORITIES[task.priority]} priority`}</span>}
          {task.category && <span className="badge">{task.category}</span>}
        </p>
      </div>

      {/* The names say which task, for someone who hears a list of all buttons. */}
      {(late || !open) && (
        <div className="task-actions">
          {late ? (
            <Button variant="secondary" aria-label={`Move to today: ${task.title}`} disabled={busy} onClick={() => run(onMoveToToday)}>
              Move to today
            </Button>
          ) : (
            <Button variant="quiet" aria-label={`Reopen: ${task.title}`} disabled={busy} onClick={() => run(onReopen)}>
              Reopen
            </Button>
          )}
        </div>
      )}
      {/* Not through run(): Delete only opens the confirm dialog. The button must stay enabled,
          because the dialog gives the focus back to it when the user cancels.
          On a phone only the picture is shown, so the button does not need a row of its own. */}
      <Button variant="quiet" className="task-delete" title="Delete" aria-label={`Delete: ${task.title}`} disabled={busy} onClick={() => onDelete(task)}>
        <Icon name="trash" size={18} />
        <span className="task-delete-word">Delete</span>
      </Button>
    </li>
  );
}
