// MapMyDay · client/src/components/routines/RoutineForm.jsx
// Create or edit a routine: name, colour, days and steps.
// Steps 3.4, 5.8, UI-10 · Weeks 3, 5 · docs/design/UI-10-routines-and-planner.md

import { useEffect, useRef, useState } from 'react';
import { DAY_NAMES, RECURRENCE_LABELS } from '../../api/routines';
import { useRoutines } from '../../context/RoutineContext';
import { useToast } from '../../context/ToastContext';
import { ROUTINE_COLORS, colorFor, isThemeColor } from '../../utils/routines';
import Button from '../common/Button';
import EditorDialog from '../common/EditorDialog';
import Icon from '../common/Icon';
import Input from '../common/Input';

let nextKey = 1;

const emptyForm = () => ({ name: '', description: '', color: ROUTINE_COLORS[0].value, type: 'daily', days: [], items: [] });

// Turn a saved routine into the form's shape, so Edit starts from what is there.
const formFrom = (routine) => ({
  name: routine.name,
  description: routine.description,
  color: isThemeColor(routine.color) ? routine.color.toUpperCase() : routine.color,
  type: routine.recurrence.type,
  days: [...routine.recurrence.days_of_week],
  items: routine.items.map((item) => ({ key: item.id, ...item, start_time: item.start_time ?? '', end_time: item.end_time ?? '' })),
});

// The create/edit panel. editing: null (closed), 'new', or the routine being edited.
export default function RoutineForm({ editing, onClose }) {
  const { createRoutine, updateRoutine } = useRoutines();
  const { pushToast } = useToast();
  const stepsRef = useRef(null);
  const focusNext = useRef(null); // after a step is added or removed: the control to go to
  const [form, setForm] = useState(emptyForm);
  const [saved, setSaved] = useState(''); // the form as it was opened, to see if something changed
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Opening: fill the form for 'new' or for the routine being edited.
  useEffect(() => {
    if (!editing) return;
    const start = editing === 'new' ? emptyForm() : formFrom(editing);
    setForm(start);
    setSaved(JSON.stringify(start));
    setError('');
  }, [editing]);

  useEffect(() => {
    if (!focusNext.current) return;
    stepsRef.current?.querySelector(focusNext.current)?.focus();
    focusNext.current = null;
  }, [form.items]);

  // The six colours of the theme, and the routine's own one if it has another. It is kept until the
  // user picks a new one.
  const own = editing && editing !== 'new' && !isThemeColor(editing.color) ? [{ name: 'Its colour now', value: editing.color }] : [];
  const colors = [...own, ...ROUTINE_COLORS];

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const toggleDay = (d) => set('days', form.days.includes(d) ? form.days.filter((x) => x !== d) : [...form.days, d].sort());
  const editItem = (key, field, value) =>
    set('items', form.items.map((item) => {
      if (item.key !== key) return item;
      // A new time makes the old length wrong. Sent along, it would even bring a cleared end time back.
      return { ...item, [field]: value, ...(field !== 'title' && { duration_minutes: null }) };
    }));

  const addItem = () => {
    const key = `new-${nextKey++}`;
    focusNext.current = `[data-row="${key}"] input`;
    set('items', [...form.items, { key, title: '', notes: '', start_time: '', end_time: '' }]);
  };
  const removeItem = (i) => {
    const neighbour = form.items[i + 1] ?? form.items[i - 1];
    focusNext.current = neighbour ? `[data-row="${neighbour.key}"] .editor-remove` : '.editor-add';
    set('items', form.items.filter((_, j) => j !== i));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    // Fast browser checks; the server checks everything again.
    if (form.type === 'custom' && form.days.length === 0) return setError('Pick at least one day for a custom routine');
    const unnamed = form.items.findIndex((item) => !item.title.trim());
    if (unnamed !== -1) {
      stepsRef.current.querySelectorAll('.editor-slot-title')[unnamed].focus();
      return setError(`Step ${unnamed + 1} needs a title`);
    }

    setSaving(true);
    setError('');
    const payload = {
      name: form.name,
      description: form.description,
      color: form.color,
      // The first and last day a routine may have are not in this form, so they are sent back unchanged.
      recurrence: { ...editing.recurrence, type: form.type, days_of_week: form.type === 'custom' ? form.days : [] },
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
    <EditorDialog
      open={Boolean(editing)}
      busy={saving}
      changed={JSON.stringify(form) !== saved}
      question="Your changes to this routine are not saved."
      onClose={onClose}
      aria-label="Routine editor"
    >
      {(leave) => (
        <form onSubmit={handleSave}>
          <h2 className="editor-title">{editing === 'new' ? 'New routine' : `Edit ${editing.name}`}</h2>

          <div className="routine-form-grid">
            <Input label="Name" required maxLength={100} value={form.name} onChange={(e) => set('name', e.target.value)} />
            <Input label="Description (optional)" maxLength={500} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>

          <fieldset className="routine-days">
            <legend className="field-label">Colour</legend>
            {colors.map(({ name, value }) => (
              <label key={value} className={form.color === value ? 'day-pick on' : 'day-pick'}>
                <input type="radio" name="routine-color" checked={form.color === value} onChange={() => set('color', value)} />
                <span className="routine-swatch" style={{ background: colorFor(value) }} aria-hidden="true" />
                {name}
              </label>
            ))}
          </fieldset>

          <div className="routine-form-grid">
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

          <h3 className="routine-items-title">Steps</h3>
          {editing !== 'new' && <p className="settings-hint">Today keeps the steps it already has. Your changes start the next day.</p>}
          {form.items.length === 0 && <p className="page-note">No steps yet. A step is one thing to do, like “06:30 Exercise”. The times are optional.</p>}
          <div ref={stepsRef}>
            <ul className="editor-rows">
              {form.items.map((item, i) => (
                <li key={item.key} data-row={item.key} className="editor-row routine-item-row">
                  <input
                    type="text"
                    className="field-input editor-slot-title"
                    aria-label={`Step ${i + 1} title`}
                    placeholder="What is this step?"
                    maxLength={255}
                    value={item.title}
                    onChange={(e) => editItem(item.key, 'title', e.target.value)}
                  />
                  <input
                    type="time"
                    className="field-input"
                    aria-label={`Step ${i + 1} start time (optional)`}
                    value={item.start_time}
                    onChange={(e) => editItem(item.key, 'start_time', e.target.value)}
                  />
                  <input
                    type="time"
                    className="field-input"
                    aria-label={`Step ${i + 1} end time (optional)`}
                    value={item.end_time}
                    onChange={(e) => editItem(item.key, 'end_time', e.target.value)}
                  />
                  <button type="button" className="editor-remove" aria-label={`Remove step ${i + 1}`} onClick={() => removeItem(i)}>
                    <Icon name="close" size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="editor-add" onClick={addItem}>
              Add step
            </Button>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="editor-foot">
            <Button variant="secondary" disabled={saving} onClick={leave}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing === 'new' ? 'Create routine' : 'Save routine'}
            </Button>
          </div>
        </form>
      )}
    </EditorDialog>
  );
}
