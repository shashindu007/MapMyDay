// MapMyDay · client/src/components/tasks/TaskCard.jsx
// One task or slot card with its buttons.
// Steps 2.8, 3.7 · Weeks 2, 3 · docs/FILE-STRUCTURE.md

import { useState } from 'react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../api/tasks';
import { wallTime } from '../../utils/dates';
import Button from '../common/Button';

const DAY_MS = 24 * 60 * 60 * 1000;

// Why "Mark done" is blocked, or '' when it is allowed.
// A task with no time counts as the whole day: it starts at 00:00 and is "old" 24 hours after 23:59.
const markDoneBlock = (task, timeZone) => {
  const now = wallTime(timeZone);
  const dayAgo = wallTime(timeZone, new Date(Date.now() - DAY_MS));
  const start = `${task.scheduled_date}T${task.scheduled_time || '00:00'}`;
  const end = `${task.scheduled_date}T${task.scheduled_time || '23:59'}`;

  // All four are text like '2026-11-11T09:30', so comparing the text compares the moments.
  if (start > now) return 'Not started yet';
  if (end < dayAgo) return 'Older than 24 hours';
  return '';
};

// onMarkDone(task) and onDelete(task) come from the page, which talks to the TaskContext.
export default function TaskCard({ task, timeZone, onMarkDone, onDelete }) {
  // While the Mark done request is running both buttons are off, so a double click cannot send it twice.
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    try {
      await action(task);
    } finally {
      setBusy(false);
    }
  };

  const finished = task.status === 'completed' || task.status === 'cancelled';
  const blocked = finished ? '' : markDoneBlock(task, timeZone);

  return (
    <li className={task.status === 'completed' ? 'task-card done' : 'task-card'}>
      <div className="task-body">
        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-description">{task.description}</p>}
        <p className="task-meta">
          {task.scheduled_time && <span className="task-time">{task.scheduled_time}</span>}
          <span className={`badge badge-${task.status}`}>{TASK_STATUSES[task.status]}</span>
          <span className={`badge badge-${task.priority}`}>{TASK_PRIORITIES[task.priority]} priority</span>
          {task.category && <span className="badge">{task.category}</span>}
        </p>
      </div>

      <div className="task-actions">
        {!finished && (
          <Button variant="secondary" disabled={busy || Boolean(blocked)} onClick={() => run(onMarkDone)}>
            Mark done
          </Button>
        )}
        {/* Not through run(): Delete only opens the confirm dialog. The button must stay enabled,
            because the dialog gives the focus back to it when the user cancels. */}
        <Button variant="danger" disabled={busy} onClick={() => onDelete(task)}>
          Delete
        </Button>
        {/* A disabled button gives no reason by itself, so the reason is written next to it. */}
        {blocked && <p className="task-blocked">{blocked}</p>}
      </div>
    </li>
  );
}
