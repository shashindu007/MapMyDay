// MapMyDay · client/src/pages/Routines.jsx
// List and edit routine templates.
// Steps 3.4, 5.8 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

import { useEffect, useId, useRef, useState } from 'react';
import { DAY_NAMES, RECURRENCE_LABELS } from '../api/routines';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Icon from '../components/common/Icon';
import Input from '../components/common/Input';
import Spinner from '../components/common/Spinner';
import { useRoutines } from '../context/RoutineContext';
import { useToast } from '../context/ToastContext';

// The words on a card for "when does this run?".
const recurrenceWords = (recurrence) =>
  recurrence.type === 'custom'
    ? recurrence.days_of_week.map((d) => DAY_NAMES[d]).join(', ')
    : RECURRENCE_LABELS[recurrence.type];

let nextKey = 1;

const emptyForm = () => ({ name: '', description: '', color: '#3B82F6', type: 'daily', days: [], items: [] });

// Turn a saved routine into the form's shape, so Edit starts from what is there.
const formFrom = (routine) => ({
  name: routine.name,
  description: routine.description,
  color: routine.color,
  type: routine.recurrence.type,
  days: [...routine.recurrence.days_of_week],
  items: routine.items.map((item) => ({ key: item.id, ...item, start_time: item.start_time ?? '', end_time: item.end_time ?? '' })),
});

// The create/edit panel. editing: null (closed), 'new', or the routine being edited.
function RoutineForm({ editing, onClose }) {
  const { createRoutine, updateRoutine } = useRoutines();
  const { pushToast } = useToast();
  const dialogRef = useRef(null);
  const descriptionId = useId();
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Opening: show the dialog and fill the form for 'new' or for the routine being edited.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!editing) {
      if (dialog.open) dialog.close();
      return;
    }
    setForm(editing === 'new' ? emptyForm() : formFrom(editing));
    setError('');
    dialog.showModal();
  }, [editing]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const toggleDay = (d) => set('days', form.days.includes(d) ? form.days.filter((x) => x !== d) : [...form.days, d].sort());
  const editItem = (key, field, value) =>
    set('items', form.items.map((item) => (item.key === key ? { ...item, [field]: value } : item)));

  const handleSave = async (e) => {
    e.preventDefault();
    // Fast browser checks; the server checks everything again.
    if (form.type === 'custom' && form.days.length === 0) return setError('Pick at least one day for a custom routine');
    const unnamed = form.items.findIndex((item) => !item.title.trim());
    if (unnamed !== -1) return setError(`Item ${unnamed + 1} needs a title`);

    setSaving(true);
    setError('');
    const payload = {
      name: form.name,
      description: form.description,
      color: form.color,
      recurrence: { type: form.type, days_of_week: form.type === 'custom' ? form.days : [] },
      // An empty time box means "no time", which the server stores as null.
      items: form.items.map(({ key: _dropped, ...item }) => ({
        ...item,
        start_time: item.start_time || null,
        end_time: item.end_time || null,
      })),
    };
    try {
      if (editing === 'new') {
        const routine = await createRoutine(payload);
        pushToast(`Routine created: ${routine.name}`, 'success');
      } else {
        await updateRoutine(editing.id, payload);
        pushToast('Routine saved', 'success');
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="editor" aria-label="Routine editor" onCancel={(e) => { e.preventDefault(); if (!saving) onClose(); }}>
      {editing && (
        <form onSubmit={handleSave}>
          <h2 className="editor-title">{editing === 'new' ? 'New routine' : `Edit ${editing.name}`}</h2>

          <div className="routine-form-grid">
            <Input label="Name" required maxLength={100} value={form.name} onChange={(e) => set('name', e.target.value)} />
            <div className="field">
              <label htmlFor={descriptionId} className="field-label">
                Description (optional)
              </label>
              <input
                id={descriptionId}
                className="field-input"
                maxLength={500}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>
            <Input label="Colour" type="color" value={form.color} onChange={(e) => set('color', e.target.value)} />
            <div className="field">
              <label className="field-label" htmlFor="routine-repeat">
                Repeats
              </label>
              <select id="routine-repeat" className="field-input" value={form.type} onChange={(e) => set('type', e.target.value)}>
                {Object.entries(RECURRENCE_LABELS).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.type === 'custom' && (
            <fieldset className="routine-days">
              <legend className="field-label">On which days?</legend>
              {DAY_NAMES.map((name, d) => (
                <label key={name} className={form.days.includes(d) ? 'day-pick on' : 'day-pick'}>
                  <input type="checkbox" checked={form.days.includes(d)} onChange={() => toggleDay(d)} />
                  {name}
                </label>
              ))}
            </fieldset>
          )}

          <h3 className="routine-items-title">Items</h3>
          {form.items.length === 0 && <p className="page-note">No items yet. An item is one step, like "06:30 Exercise".</p>}
          <ul className="editor-rows">
            {form.items.map((item, i) => (
              <li key={item.key} className="editor-row routine-item-row">
                <input
                  type="text"
                  className="field-input editor-slot-title"
                  aria-label={`Item ${i + 1} title`}
                  placeholder="What is this step?"
                  maxLength={255}
                  value={item.title}
                  onChange={(e) => editItem(item.key, 'title', e.target.value)}
                />
                <input
                  type="time"
                  className="field-input"
                  aria-label={`Item ${i + 1} start time (optional)`}
                  value={item.start_time}
                  onChange={(e) => editItem(item.key, 'start_time', e.target.value)}
                />
                <input
                  type="time"
                  className="field-input"
                  aria-label={`Item ${i + 1} end time (optional)`}
                  value={item.end_time}
                  onChange={(e) => editItem(item.key, 'end_time', e.target.value)}
                />
                <button
                  type="button"
                  className="editor-remove"
                  aria-label={`Remove item ${i + 1}`}
                  onClick={() => set('items', form.items.filter((x) => x.key !== item.key))}
                >
                  <Icon name="close" size={16} />
                </button>
              </li>
            ))}
          </ul>
          <Button
            variant="secondary"
            onClick={() => set('items', [...form.items, { key: `new-${nextKey++}`, title: '', notes: '', start_time: '', end_time: '' }])}
          >
            Add item
          </Button>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="editor-foot">
            <Button variant="secondary" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing === 'new' ? 'Create routine' : 'Save routine'}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export default function Routines() {
  const { routines, loading, error, fetchRoutines, toggleRoutine, deleteRoutine } = useRoutines();
  const { pushToast } = useToast();
  const [editing, setEditing] = useState(null); // null, 'new', or a routine
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchRoutines();
  }, [fetchRoutines]);

  const handleToggle = async (routine) => {
    try {
      const updated = await toggleRoutine(routine.id, !routine.is_active);
      pushToast(updated.is_active ? `${updated.name} is on` : `${updated.name} is off`, 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteRoutine(toDelete.id);
      pushToast('Routine deleted', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  let list;
  if (loading && routines.length === 0) {
    list = <Spinner label="Loading your routines…" />;
  } else if (error) {
    list = (
      <div className="card tasks-empty">
        <p className="form-error" role="alert">
          {error}
        </p>
        <Button variant="secondary" onClick={fetchRoutines}>
          Try again
        </Button>
      </div>
    );
  } else if (routines.length === 0) {
    list = (
      <div className="card tasks-empty">
        <p>No routines yet. A routine is a set of steps that repeats, like a morning routine.</p>
      </div>
    );
  } else {
    list = (
      <ul className="task-list routine-list">
        {routines.map((routine) => (
          <li key={routine.id} className="task-card">
            <div className="task-body">
              {/* h2: right under the page's h1 (Step 5.8: an h3 here skipped a level, and a screen
                  reader's list of headings then looks like something is missing). Same look: .task-title. */}
              <h2 className="task-title">
                <span className="routine-dot" style={{ background: routine.color }} aria-hidden="true" />
                {routine.name}
                {!routine.is_active && <span className="badge"> Off</span>}
              </h2>
              {routine.description && <p className="task-description">{routine.description}</p>}
              <p className="task-meta">
                <span className="badge">{recurrenceWords(routine.recurrence)}</span>
                <span className="badge">
                  {routine.items.length} {routine.items.length === 1 ? 'item' : 'items'}
                </span>
              </p>
            </div>
            <div className="task-actions">
              <Button variant="secondary" onClick={() => handleToggle(routine)}>
                {routine.is_active ? 'Turn off' : 'Turn on'}
              </Button>
              <Button variant="secondary" onClick={() => setEditing(routine)}>
                Edit
              </Button>
              <Button variant="quiet" onClick={() => setToDelete(routine)}>
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>Routines</h1>
          <p className="page-note">Steps that repeat on the days you choose.</p>
        </div>
        <Button onClick={() => setEditing('new')}>New routine</Button>
      </div>

      {list}

      <RoutineForm editing={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this routine?"
        message={toDelete ? `"${toDelete.name}" and its daily copies will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
