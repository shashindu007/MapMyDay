// MapMyDay · client/src/pages/Tasks.jsx
// Task log: search, filters, groups by day, mark done, delete (confirm dialog, then a toast).
// Steps 2.8, 2.9 · Week 2 · docs/FILE-STRUCTURE.md

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { listCategories } from '../api/categories';
import { TASK_PRIORITIES, TASK_STATUSES } from '../api/tasks';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Input from '../components/common/Input';
import Spinner from '../components/common/Spinner';
import TaskCard from '../components/tasks/TaskCard';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { useToast } from '../context/ToastContext';
import { addDays, dayLabel, formatDay, todayIn } from '../utils/dates';

const LOG_DAYS = 7; // today and the 6 days before it

// A labelled <select> that looks like Input. options: [[value, text], ...]
function SelectField({ label, options, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <select id={id} className="field-input" {...props}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

// The form to add a task. onCreated(task) tells the page, so it can show a message.
function NewTaskForm({ today, onCreated }) {
  const { createTask } = useTasks();
  const descriptionId = useId();
  const categoryListId = useId();

  const emptyForm = { title: '', description: '', category: '', priority: 'medium', scheduled_date: today, scheduled_time: '' };
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [categories, setCategories] = useState([]);

  // The user's task categories, offered as suggestions. The form still works if this fails.
  useEffect(() => {
    let active = true;
    listCategories('task')
      .then((data) => {
        if (active) setCategories(data.categories);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      // An empty time box means "no time", which the server stores as null.
      const task = await createTask({ ...form, scheduled_time: form.scheduled_time || null });
      setForm({ ...emptyForm, scheduled_date: form.scheduled_date }); // keep the day, for adding several
      onCreated(task);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card task-form" onSubmit={handleSubmit}>
      <h2>New task</h2>
      <div className="task-form-grid">
        <Input
          className="task-form-wide"
          label="Title"
          name="title"
          required
          maxLength={255}
          value={form.title}
          onChange={update}
          error={fieldErrors.title}
        />
        <div className="field task-form-wide">
          <label htmlFor={descriptionId} className="field-label">
            Description (optional)
          </label>
          <textarea
            id={descriptionId}
            className="field-input"
            name="description"
            rows={2}
            maxLength={2000}
            value={form.description}
            onChange={update}
          />
          {fieldErrors.description && <p className="field-error">{fieldErrors.description}</p>}
        </div>
        {/* list + <datalist>: a text box that also offers the saved categories. Any other name can be typed. */}
        <Input
          label="Category (optional)"
          name="category"
          maxLength={100}
          list={categoryListId}
          value={form.category}
          onChange={update}
          error={fieldErrors.category}
        />
        <datalist id={categoryListId}>
          {categories.map((c) => (
            <option key={c.id} value={c.name} />
          ))}
        </datalist>
        <SelectField
          label="Priority"
          name="priority"
          value={form.priority}
          onChange={update}
          options={Object.entries(TASK_PRIORITIES)}
        />
        <Input
          label="Day"
          name="scheduled_date"
          type="date"
          required
          value={form.scheduled_date}
          onChange={update}
          error={fieldErrors.scheduled_date}
        />
        <Input
          label="Time (optional)"
          name="scheduled_time"
          type="time"
          value={form.scheduled_time}
          onChange={update}
          error={fieldErrors.scheduled_time}
        />
      </div>

      <div className="task-form-foot">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add task'}
        </Button>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

export default function Tasks() {
  const { user } = useAuth();
  const { tasks, loading, error, fetchTasks, updateTaskStatus, deleteTask } = useTasks();
  const { pushToast } = useToast();

  // The log is today and the 6 days before it, counted in the user's own timezone.
  const today = todayIn(user.timezone);
  const firstDay = addDays(today, -(LOG_DAYS - 1));

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [day, setDay] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null); // the task the confirm dialog is asking about
  const [deleting, setDeleting] = useState(false);
  const countRef = useRef(null);
  const focusCountNext = useRef(false);

  // After a delete, the button that opened the dialog is gone with its card. Put the focus on the count,
  // so a keyboard user stays in the list and does not start again from the top of the page.
  // This must wait until the dialog has closed: an open modal dialog does not let the focus leave it.
  // An effect in a child (ConfirmDialog closing) runs before this effect in its parent.
  useEffect(() => {
    if (!taskToDelete && focusCountNext.current) {
      focusCountNext.current = false;
      countRef.current?.focus();
    }
  }, [taskToDelete]);

  // Load when the page opens. today and firstDay are text, so this runs again only when the day changes.
  useEffect(() => {
    fetchTasks({ date_from: firstDay, date_to: today });
  }, [fetchTasks, firstDay, today]);

  // Everything below is CALCULATED from tasks and the filters. None of it is stored in state,
  // so the count, the groups and the cards can never disagree.

  const dayOptions = useMemo(() => {
    const days = Array.from({ length: LOG_DAYS }, (_, i) => addDays(today, -i));
    return [['all', 'All 7 days'], ...days.map((d) => [d, `${dayLabel(d, today)} (${formatDay(d)})`])];
  }, [today]);

  const visibleTasks = useMemo(() => {
    const words = search.trim().toLowerCase();
    return tasks.filter((task) => {
      // A task added for a later day is in the list too, but it is not part of the 7-day log yet.
      if (!task.scheduled_date || task.scheduled_date < firstDay || task.scheduled_date > today) return false;
      if (status !== 'all' && task.status !== status) return false;
      if (day !== 'all' && task.scheduled_date !== day) return false;
      if (words && !`${task.title} ${task.description}`.toLowerCase().includes(words)) return false;
      return true;
    });
  }, [tasks, search, status, day, firstDay, today]);

  // [{ day, tasks }], newest day first. Inside a day: tasks with a time in time order, then the rest.
  const groups = useMemo(() => {
    const byDay = new Map();
    for (const task of visibleTasks) {
      if (!byDay.has(task.scheduled_date)) byDay.set(task.scheduled_date, []);
      byDay.get(task.scheduled_date).push(task);
    }
    const timeKey = (task) => task.scheduled_time || '99:99'; // no time sorts last
    return [...byDay.keys()]
      .sort()
      .reverse()
      .map((d) => ({ day: d, tasks: byDay.get(d).sort((a, b) => timeKey(a).localeCompare(timeKey(b))) }));
  }, [visibleTasks]);

  const count = visibleTasks.length;
  const filtersOn = search.trim() !== '' || status !== 'all' || day !== 'all';

  const handleCreated = (task) => {
    const inLog = task.scheduled_date >= firstDay && task.scheduled_date <= today;
    const text = inLog
      ? `Task added: ${task.title}`
      : `Task saved for ${formatDay(task.scheduled_date)}. This page shows the last ${LOG_DAYS} days, so it is not in the list.`;
    pushToast(text, 'success');
  };

  const handleMarkDone = async (task) => {
    try {
      await updateTaskStatus(task.id, 'completed');
      pushToast(`Marked done: ${task.title}`, 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  // Delete has two steps. Step 1: the card's Delete button only remembers the task, which opens the dialog.
  const askDelete = (task) => setTaskToDelete(task);

  // Step 2: the user pressed Delete inside the dialog.
  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(taskToDelete.id);
      pushToast('Task deleted', 'success');
      focusCountNext.current = true; // see the effect above
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setDeleting(false);
      setTaskToDelete(null); // closes the dialog
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatus('all');
    setDay('all');
  };

  // What to show under the filters: one of loading, error, empty, or the groups.
  let list;
  if (loading && tasks.length === 0) {
    list = <Spinner label="Loading your tasks…" />;
  } else if (error) {
    list = (
      <div className="card tasks-empty">
        <p className="form-error" role="alert">
          {error}
        </p>
        <Button variant="secondary" onClick={() => fetchTasks({ date_from: firstDay, date_to: today })}>
          Try again
        </Button>
      </div>
    );
  } else if (count === 0) {
    list = (
      <div className="card tasks-empty">
        <p>{filtersOn ? 'No task matches your search and filters.' : `No tasks in the last ${LOG_DAYS} days. Use "New task" to add one.`}</p>
        {filtersOn && (
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>
    );
  } else {
    list = groups.map((group) => (
      <section key={group.day} className="task-group">
        <h2 className="task-group-title">
          {dayLabel(group.day, today)} <span className="task-group-date">{formatDay(group.day)}</span>
        </h2>
        <ul className="task-list">
          {group.tasks.map((task) => (
            <TaskCard key={task.id} task={task} timeZone={user.timezone} onMarkDone={handleMarkDone} onDelete={askDelete} />
          ))}
        </ul>
      </section>
    ));
  }

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="page-note">A log of your last {LOG_DAYS} days.</p>
        </div>
        {/* aria-expanded tells a screen reader whether the form is open. */}
        <Button aria-expanded={formOpen} onClick={() => setFormOpen(!formOpen)}>
          {formOpen ? 'Close form' : 'New task'}
        </Button>
      </div>

      {/* The form only exists while it is open. It stays open after an add, for adding several. */}
      {formOpen && <NewTaskForm today={today} onCreated={handleCreated} />}

      <div className="card filters">
        <Input
          label="Search"
          type="search"
          placeholder="Title or description"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <SelectField
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[['all', 'All statuses'], ...Object.entries(TASK_STATUSES)]}
        />
        <SelectField label="Day" value={day} onChange={(e) => setDay(e.target.value)} options={dayOptions} />
      </div>

      {/* tabIndex -1: code can put the focus here (after a delete), but Tab does not stop on it. */}
      <p className="tasks-count" aria-live="polite" tabIndex={-1} ref={countRef}>
        {count} {count === 1 ? 'task' : 'tasks'}
      </p>

      {list}

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete this task?"
        message={taskToDelete ? `"${taskToDelete.title}" will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </section>
  );
}
