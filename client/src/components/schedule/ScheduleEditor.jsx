// MapMyDay · client/src/components/schedule/ScheduleEditor.jsx
// Edit a day's slots. Shows the day as a route and marks what cannot be saved while the user types.
// Steps 3.3, 5.8, UI-10, UI-15 · Weeks 3, 5 · docs/design/UI-10-routines-and-planner.md

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listRoutines } from '../../api/routines';
import { TASK_PRIORITIES } from '../../api/tasks';
import { useAuth } from '../../context/AuthContext';
import { useRoutines } from '../../context/RoutineContext';
import { useSchedule } from '../../context/ScheduleContext';
import { useScheduleEditor } from '../../context/ScheduleEditorContext';
import { useToast } from '../../context/ToastContext';
import { dayLabel, formatDay, todayIn, wallTime } from '../../utils/dates';
import { runsOn, slotForSave, toMin } from '../../utils/dayItems';
import { checkRows, nextSlotTimes, planRoute } from '../../utils/planner';
import Button from '../common/Button';
import EditorDialog from '../common/EditorDialog';
import Icon from '../common/Icon';
import LoadError from '../common/LoadError';
import Spinner from '../common/Spinner';
import PlanRoute from './PlanRoute';

let nextKey = 1;

// What the user's routines will put into a day to come. Their steps become slots only when that day
// is there, so without this the planner would call their time free.
const stepsFor = (routines, date) =>
  routines
    .filter((routine) => runsOn(routine.recurrence, date))
    .flatMap((routine) => routine.items.filter((item) => item.start_time && item.end_time))
    .map((item) => ({ key: `step-${item.id}`, id: item.id, title: item.title, slot_start_time: item.start_time, slot_end_time: item.end_time }));

const BLANK = { rows: null, saved: '', steps: [], error: '' };

// Lives ONCE, in the app shell. Any page calls openEditor(date) and this panel appears.
export default function ScheduleEditor() {
  const { user } = useAuth();
  const { editingDate, closeEditor } = useScheduleEditor();
  const { fetchDay, saveDay } = useSchedule();
  const { fetchDaily } = useRoutines();
  const { pushToast } = useToast();
  const titleRef = useRef(null);
  const rowsRef = useRef(null);
  const focusNext = useRef(null); // after a row is added or removed: the control to go to

  // rows: null until THIS day is loaded. Without that rule the rows of the day before stayed when a
  // load failed, and Save wrote them over the wrong day (UI-10).
  const [{ rows, saved, steps, error: loadError }, setDay] = useState(BLANK);
  const latestLoad = useRef(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const today = todayIn(user.timezone);
  const isToday = editingDate === today;

  // Load a day fresh from the server into editable rows.
  // A row keeps every field of its slot (its id, routine links), so saving loses nothing.
  const load = useCallback(
    async (date) => {
      const request = ++latestLoad.current; // only the day that was opened last may be shown
      const now = todayIn(user.timezone);
      try {
        // Today: first let the server put today's routine steps in, so the planner shows the same day
        // as the Today page. If only this fails, the day can still be planned.
        if (date === now) await fetchDaily(date).catch(() => {});
        const [slots, routines] = await Promise.all([
          fetchDay(date, { force: true }),
          date > now ? listRoutines(true).then((data) => data.routines, () => []) : [],
        ]);
        if (request !== latestLoad.current) return;
        const loaded = slots.map((slot) => ({ ...slot, key: slot.id }));
        setDay({ rows: loaded, saved: JSON.stringify(loaded), steps: stepsFor(routines, date), error: '' });
      } catch (err) {
        if (request === latestLoad.current) setDay({ ...BLANK, error: err.message });
      }
    },
    [user.timezone, fetchDay, fetchDaily],
  );

  useEffect(() => {
    if (!editingDate) return undefined;
    setDay(BLANK);
    setError('');
    load(editingDate);
    return () => {
      latestLoad.current += 1; // closed, or another day: an answer for this one is too late
    };
  }, [editingDate, load]);

  // Step 5.8: showModal() puts the focus on the first control, but what is there changes when the day
  // is loaded, and the focus then fell out to the page. The title stays, and it says which day is
  // being planned; the next Tab goes on to the first field.
  useEffect(() => {
    if (editingDate) titleRef.current?.focus();
  }, [editingDate]);

  useEffect(() => {
    if (!focusNext.current) return;
    rowsRef.current?.parentElement.querySelector(focusNext.current)?.focus();
    focusNext.current = null;
  }, [rows]);

  // A step that already has its slot in the day (or whose slot was moved) is not shown twice.
  const openSteps = useMemo(() => steps.filter((step) => !rows?.some((row) => row.routine_item_id === step.id)), [steps, rows]);
  const checks = useMemo(() => checkRows(rows ?? [], openSteps), [rows, openSteps]);
  const route = useMemo(() => planRoute(rows ?? [], openSteps), [rows, openSteps]);
  const clashes = checks.filter((check) => check.isClash).length;

  const setRows = (next) => {
    setDay((day) => ({ ...day, rows: next }));
    setError('');
  };
  const edit = (key, field, value) => setRows(rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));

  const addRow = () => {
    const { start, end } = nextSlotTimes(rows, isToday ? toMin(wallTime(user.timezone).slice(11)) : null);
    const key = `new-${nextKey++}`;
    focusNext.current = `[data-row="${key}"] .editor-slot-title`; // the times are filled in, so the title is next
    setRows([...rows, { key, slot_start_time: start, slot_end_time: end, title: '', priority: 'medium', status: 'pending' }]);
  };

  const removeRow = (i) => {
    const neighbour = rows[i + 1] ?? rows[i - 1];
    focusNext.current = neighbour ? `[data-row="${neighbour.key}"] .editor-remove` : '.editor-add';
    setRows(rows.filter((_, j) => j !== i));
  };

  const handleSave = async () => {
    // The fast browser check. The server checks again; this only saves a round trip.
    const bad = rows.findIndex((row, i) => !row.title.trim() || checks[i].problem);
    if (bad !== -1) {
      const untitled = !rows[bad].title.trim();
      setError(untitled ? `Slot ${bad + 1} needs a title` : `“${rows[bad].title.trim()}”: ${checks[bad].problem.replace(/^[A-Z]/, (c) => c.toLowerCase())}`);
      rowsRef.current.children[bad].querySelector(untitled ? '.editor-slot-title' : 'input').focus();
      return;
    }
    setSaving(true);
    setError('');
    try {
      // The whole day is replaced in one request; the server checks it all before writing.
      await saveDay(editingDate, rows.map(slotForSave));
      pushToast('Day saved', 'success');
      closeEditor();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <EditorDialog
      open={Boolean(editingDate)}
      busy={saving}
      changed={rows !== null && JSON.stringify(rows) !== saved}
      question="Your changes to this day are not saved."
      onClose={closeEditor}
      aria-labelledby={editingDate ? 'editor-title' : undefined}
      data-wide=""
    >
      {(leave) => (
        <>
          {/* tabIndex -1: code can put the focus here (on opening), but Tab does not stop on it. */}
          <h2 id="editor-title" className="editor-title" tabIndex={-1} ref={titleRef}>
            Plan {dayLabel(editingDate, today).toLowerCase()} <span className="editor-date">{formatDay(editingDate)}</span>
          </h2>

          {loadError && <LoadError what="This day" error={loadError} onRetry={() => load(editingDate)} />}
          {!rows && !loadError && <Spinner label="Loading this day…" />}

          {rows && (
            <div className="plan-grid">
              <PlanRoute route={route} seed={editingDate} />
              <div>
                {rows.length === 0 && <p className="page-note">No slots yet. Add the first one.</p>}
                <ul className="editor-rows" ref={rowsRef}>
                  {rows.map((row, i) => {
                    const { problem, isClash, note } = checks[i];
                    const noteId = problem || note ? `note-${row.key}` : undefined;
                    const time = { type: 'time', 'aria-invalid': problem ? true : undefined, 'aria-describedby': noteId };
                    return (
                      <li key={row.key} data-row={row.key} className={isClash ? 'editor-row is-clash' : 'editor-row'}>
                        <input
                          {...time}
                          className="field-input"
                          aria-label={`Slot ${i + 1} start time`}
                          value={row.slot_start_time}
                          onChange={(e) => edit(row.key, 'slot_start_time', e.target.value)}
                        />
                        <input
                          {...time}
                          className="field-input"
                          aria-label={`Slot ${i + 1} end time`}
                          value={row.slot_end_time}
                          onChange={(e) => edit(row.key, 'slot_end_time', e.target.value)}
                        />
                        <input
                          type="text"
                          className="field-input editor-slot-title"
                          aria-label={`Slot ${i + 1} title`}
                          placeholder="What will you do?"
                          maxLength={255}
                          value={row.title}
                          onChange={(e) => edit(row.key, 'title', e.target.value)}
                        />
                        <select
                          className="field-input"
                          aria-label={`Slot ${i + 1} priority`}
                          value={row.priority}
                          onChange={(e) => edit(row.key, 'priority', e.target.value)}
                        >
                          {Object.entries(TASK_PRIORITIES).map(([value, text]) => (
                            <option key={value} value={value}>
                              {text}
                            </option>
                          ))}
                        </select>
                        <button type="button" className="editor-remove" aria-label={`Remove slot ${i + 1}`} onClick={() => removeRow(i)}>
                          <Icon name="close" size={16} />
                        </button>
                        {noteId && (
                          <p id={noteId} className={problem ? 'editor-note field-error' : 'editor-note'}>
                            {problem || note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {/* Said out loud when it changes: the marks on the rows can only be seen. */}
                <p className="visually-hidden" role="status">
                  {clashes > 0 && `${clashes} slots are at the same time`}
                </p>

                <Button variant="secondary" className="editor-add" onClick={addRow}>
                  Add slot
                </Button>
              </div>
            </div>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {/* Cancel is always there: a phone has no Escape key, and a sleeping server can take a minute. */}
          <div className="editor-foot">
            <Button variant="secondary" disabled={saving} onClick={leave}>
              Cancel
            </Button>
            {rows && (
              <Button disabled={saving} onClick={handleSave}>
                {saving ? 'Saving…' : 'Save day'}
              </Button>
            )}
          </div>
        </>
      )}
    </EditorDialog>
  );
}
