// MapMyDay · client/src/pages/Tasks.jsx
// Tasks in three tabs (to do, done, all): complete with Undo, move to today, search, delete with a confirm dialog.
// Steps 2.8, 2.9, UI-09 · Week 2 · docs/FILE-STRUCTURE.md

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listCategories } from '../api/categories';
import { TASK_PRIORITIES, TASK_STATUSES } from '../api/tasks';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import Input from '../components/common/Input';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import TaskCard from '../components/tasks/TaskCard';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { useToast } from '../context/ToastContext';
import { countWords, dayLabel, formatDay, todayIn, wallTime } from '../utils/dates';
import { DONE_DAYS, groupAll, groupDone, groupTodo, moveToToday, splitTasks, taskQueries } from '../utils/taskGroups';

const TABS = [
  ['todo', 'To do'],
  ['done', 'Done'],
  ['all', 'All'],
];
const FRESH_MS = 1100; // a finished task stays this long, so its punch can be seen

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
      // An empty box means "no day" or "no time", which the server stores as null. No day: no time either.
      const task = await createTask({
        ...form,
        scheduled_date: form.scheduled_date || null,
        scheduled_time: (form.scheduled_date && form.scheduled_time) || null,
      });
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
          label="Day (optional)"
          name="scheduled_date"
          type="date"
          value={form.scheduled_date}
          onChange={update}
          error={fieldErrors.scheduled_date}
        />
        <Input
          label="Time (optional)"
          name="scheduled_time"
          type="time"
          disabled={!form.scheduled_date}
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

// The tabs, as WAI-ARIA describes them: Tab stops once on the row, the arrow keys move inside it.
// counts: null while the tasks are not loaded. A 0 would say that there are none.
function Tabs({ tab, counts, onChange }) {
  const move = (e) => {
    const at = TABS.findIndex(([key]) => key === tab);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const [key] = TABS[(to + TABS.length) % TABS.length];
    onChange(key);
    document.getElementById(`tab-${key}`).focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label="Tasks" onKeyDown={move}>
      {TABS.map(([key, name]) => (
        <button
          key={key}
          type="button"
          role="tab"
          id={`tab-${key}`}
          className="tab"
          aria-selected={key === tab}
          aria-controls="task-panel"
          tabIndex={key === tab ? 0 : -1}
          onClick={() => onChange(key)}
        >
          {name}{' '}
          {counts ? (
            <span className="tab-count">{counts[key]}</span>
          ) : (
            <span className="tab-count" aria-hidden="true">
              –
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// The heading of a group: 'late', 'none' or a day.
const groupTitle = (key, today) => {
  if (key === 'late') return ['Late', 'still open from earlier days'];
  if (key === 'none') return ['No day', 'do them when it suits you'];
  return [dayLabel(key, today), formatDay(key)];
};

// The words of a tab with nothing in it: [title, text].
const EMPTY = {
  todo: ['Nothing to do', 'Enjoy it, or add a task.'],
  done: ['Nothing finished yet', `A task you finish stays here for ${DONE_DAYS} days.`],
  all: ['No tasks yet', 'A task is one thing to do, with or without a day.'],
};

export default function Tasks() {
  const { user } = useAuth();
  const { tasks, isLoaded, error, fetchTasks, updateTaskStatus, updateTask, deleteTask } = useTasks();
  const { pushToast } = useToast();
  const timeZone = user.timezone;
  const today = todayIn(timeZone);

  // The tab is in the address (?tab=done), so a refresh and a bookmark open the same one.
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'todo';
  const setTab = (key) => setParams(key === 'todo' ? {} : { tab: key }, { replace: true });

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [day, setDay] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [fresh, setFresh] = useState([]); // ids finished a moment ago: still shown in To do
  const [taskToDelete, setTaskToDelete] = useState(null); // the task the confirm dialog is asking about
  const [deleting, setDeleting] = useState(false);
  const listRef = useRef(null);
  const focusTabNext = useRef(false);
  const freshTimers = useRef(new Set());

  useEffect(() => {
    const timers = freshTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  // After a delete, the button that opened the dialog is gone with its card. Put the focus on the open tab,
  // so a keyboard user stays at the list and does not start again from the top of the page.
  // This must wait until the dialog has closed: an open modal dialog does not let the focus leave it.
  // An effect in a child (ConfirmDialog closing) runs before this effect in its parent.
  useEffect(() => {
    if (!taskToDelete && focusTabNext.current) {
      focusTabNext.current = false;
      document.querySelector('.tab[aria-selected="true"]')?.focus();
    }
  }, [taskToDelete]);

  // Load when the page opens and when the user comes back to the tab. today is text, so this runs again
  // only when the day changes.
  const load = useCallback((options) => fetchTasks(taskQueries(today), options), [fetchTasks, today]);
  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  // Everything below is CALCULATED from tasks and the filters. None of it is stored in state,
  // so the counts, the groups and the cards can never disagree.

  // Search works in all tabs, and the numbers on the tabs follow it: so the user sees where the matches are.
  const tabs = useMemo(() => {
    const words = search.trim().toLowerCase();
    return splitTasks(
      tasks.filter((task) => `${task.title} ${task.description} ${task.category}`.toLowerCase().includes(words)),
      today,
      timeZone,
    );
  }, [tasks, search, today, timeZone]);

  const visible = useMemo(() => {
    if (tab === 'todo') {
      const open = new Set(tabs.todo);
      return tasks.filter((task) => open.has(task) || fresh.includes(task.id));
    }
    if (tab === 'done') return tabs.done;
    return tabs.all.filter((task) => (status === 'all' || task.status === status) && (day === 'all' || (task.scheduled_date ?? 'none') === day));
  }, [tab, tabs, tasks, fresh, status, day]);

  const groups = useMemo(() => {
    if (tab === 'todo') return groupTodo(visible, today);
    return tab === 'done' ? groupDone(visible, timeZone) : groupAll(visible);
  }, [tab, visible, today, timeZone]);

  // Only the days that have a task. The day that is chosen stays in the list, even if its last task is gone.
  const dayOptions = useMemo(() => {
    const days = new Set(groupAll(tabs.all).map((group) => group.key));
    if (day !== 'all') days.add(day);
    return [['all', 'All days'], ...[...days].map((key) => [key, key === 'none' ? 'No day' : `${dayLabel(key, today)} (${formatDay(key)})`])];
  }, [tabs, day, today]);

  const filterCount = tab === 'all' ? Number(status !== 'all') + Number(day !== 'all') : 0;
  const narrowed = search.trim() !== '' || filterCount > 0;

  const clearFilters = () => {
    setSearch('');
    setStatus('all');
    setDay('all');
  };

  // Every change goes through here, so a failure always becomes a toast and nothing crashes.
  const attempt = async (change) => {
    try {
      await change();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const setTaskStatus = (task, next, text) =>
    attempt(async () => {
      await updateTaskStatus(task.id, next);
      setFresh((current) => current.filter((id) => id !== task.id));
      pushToast(`${text}: ${task.title}`);
      keepFocus(() => document.getElementById(`task-${task.id}`));
    });

  const handleComplete = (task) =>
    attempt(async () => {
      const at = checks().findIndex((button) => button.id === `task-${task.id}`);
      await updateTaskStatus(task.id, 'completed');
      setFresh((current) => [...current, task.id]);
      const timer = setTimeout(() => {
        freshTimers.current.delete(timer);
        setFresh((current) => current.filter((id) => id !== task.id));
      }, FRESH_MS);
      freshTimers.current.add(timer);
      pushToast(`Completed: ${task.title}`, 'success', { label: 'Undo', onClick: () => setTaskStatus(task, task.status, 'Undone') });
      // The circle that was pressed is not a button any more. Go to the one that took its place, so
      // several tasks can be completed one after the other with the keyboard.
      keepFocus(() => checks()[at] ?? checks().at(-1));
    });

  const checks = () => [...(listRef.current?.querySelectorAll('button.task-check') ?? [])];

  // If the change removed the button that had the focus, put the focus on another one.
  const keepFocus = (target) =>
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      (target() ?? document.querySelector('.tab[aria-selected="true"]'))?.focus({ preventScroll: true });
    });

  const handleMove = (task) =>
    attempt(async () => {
      await updateTask(task.id, moveToToday(task, wallTime(timeZone)));
      const undo = () =>
        attempt(async () => {
          await updateTask(task.id, { scheduled_date: task.scheduled_date, scheduled_time: task.scheduled_time });
          pushToast(`Undone: ${task.title}`);
        });
      pushToast(`Moved to today: ${task.title}`, 'success', { label: 'Undo', onClick: undo });
      keepFocus(() => document.getElementById(`task-${task.id}`));
    });

  // A new task is open, so it is in To do, whatever its day. Go there, and let nothing hide it.
  const handleCreated = (task) => {
    clearFilters();
    setTab('todo');
    const isLater = task.scheduled_date && task.scheduled_date !== today;
    pushToast(`Task added${isLater ? ` for ${formatDay(task.scheduled_date)}` : ''}: ${task.title}`, 'success');
  };

  // Delete has two steps. The card's Delete button only remembers the task, which opens the dialog.
  // This is step 2: the user pressed Delete inside the dialog.
  const confirmDelete = async () => {
    setDeleting(true);
    await attempt(async () => {
      await deleteTask(taskToDelete.id);
      pushToast('Task deleted', 'success');
      focusTabNext.current = true; // see the effect above
    });
    setDeleting(false);
    setTaskToDelete(null); // closes the dialog
  };

  // What to show in the panel: one of loading, error, empty, or the groups.
  let list;
  if (!isLoaded) {
    list = !error && (
      <Spinner label="Loading your tasks…">
        <Blank rem={5} />
        <Blank rem={5} />
        <Blank rem={5} />
      </Spinner>
    );
  } else if (visible.length === 0 && narrowed) {
    list = (
      <div className="card tasks-empty">
        <p>No task here matches your search.</p>
        <Button variant="secondary" onClick={clearFilters}>
          Show all
        </Button>
      </div>
    );
  } else if (visible.length === 0) {
    const [title, text] = EMPTY[tab];
    list = (
      <EmptyState seed={`tasks ${tab}`} title={title} text={text}>
        {tab === 'done' ? (
          <Button variant="secondary" onClick={() => setTab('todo')}>
            Open To do
          </Button>
        ) : (
          !formOpen && (
            <Button variant="secondary" onClick={() => setFormOpen(true)}>
              New task
            </Button>
          )
        )}
      </EmptyState>
    );
  } else {
    list = groups.map(({ key, tasks: groupTasks }) => {
      const [name, note] = groupTitle(key, today);
      return (
        <section key={key} className="task-group">
          <h2 className="task-group-title">
            {name} <span className="task-group-date">{note}</span>
          </h2>
          <ul className="task-list">
            {groupTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                today={today}
                timeZone={timeZone}
                fresh={fresh.includes(task.id)}
                onComplete={handleComplete}
                onReopen={(t) => setTaskStatus(t, 'pending', 'Reopened')}
                onMoveToToday={handleMove}
                onDelete={setTaskToDelete}
              />
            ))}
          </ul>
        </section>
      );
    });
  }

  return (
    <section className="page">
      <div className="page-head">
        <h1>Tasks</h1>
        {/* aria-expanded tells a screen reader whether the form is open. */}
        <Button aria-expanded={formOpen} onClick={() => setFormOpen(!formOpen)}>
          {formOpen ? 'Close form' : 'New task'}
        </Button>
      </div>

      {/* The form only exists while it is open. It stays open after an add, for adding several. */}
      {formOpen && <NewTaskForm today={today} onCreated={handleCreated} />}

      <div className="tasks-bar">
        <Tabs tab={tab} counts={isLoaded ? { todo: tabs.todo.length, done: tabs.done.length, all: tabs.all.length } : null} onChange={setTab} />
        <div className="task-search">
          <Icon name="search" size={18} />
          <input type="search" className="field-input" aria-label="Search tasks" placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {tab === 'all' && (
          <Button variant="secondary" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>
            {filterCount ? `Filter (${filterCount} on)` : 'Filter'}
          </Button>
        )}
      </div>

      {tab === 'all' && filterOpen && (
        <div className="card filters">
          <SelectField
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[['all', 'All statuses'], ...Object.entries(TASK_STATUSES)]}
          />
          <SelectField label="Day" value={day} onChange={(e) => setDay(e.target.value)} options={dayOptions} />
        </div>
      )}

      {/* For the ear: the tabs show the numbers to the eye. */}
      <p className="visually-hidden tasks-count" aria-live="polite">
        {isLoaded && countWords(visible.length, 'task')}
      </p>

      {error && <LoadError what="Your tasks" error={error} isOld={isLoaded} onRetry={() => load({ isRetry: true })} />}

      <div id="task-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} ref={listRef}>
        {list}
      </div>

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
