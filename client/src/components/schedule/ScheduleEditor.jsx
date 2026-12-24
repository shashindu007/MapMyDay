// MapMyDay · client/src/components/schedule/ScheduleEditor.jsx
// Edit a day's slots. Checks overlap in the browser for a fast message.
// Steps 3.3, 5.8 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

import { useEffect, useRef, useState } from 'react';
import { TASK_PRIORITIES } from '../../api/tasks';
import { useAuth } from '../../context/AuthContext';
import { useSchedule } from '../../context/ScheduleContext';
import { useScheduleEditor } from '../../context/ScheduleEditorContext';
import { useToast } from '../../context/ToastContext';
import { dayLabel, formatDay, todayIn, wallTime } from '../../utils/dates';
import { slotForSave } from '../../utils/dayItems';
import Button from '../common/Button';
import Icon from '../common/Icon';
import Spinner from '../common/Spinner';

// type="time" inputs always give padded 'HH:MM', so times can be compared as plain text.
const toMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// Where should a new slot start? After the last slot; on an empty day: today at the next half
// hour (the guide's rule), any other day at 09:00. The end is one hour later, capped at 23:59.
const nextSlotTimes = (rows, isToday, timeZone) => {
  let start;
  if (rows.length > 0) {
    start = rows.reduce((latest, row) => (row.slot_end_time > latest ? row.slot_end_time : latest), '00:00');
  } else if (isToday) {
    const now = toMin(wallTime(timeZone).slice(11));
    start = toTime(Math.min(Math.ceil(now / 30) * 30, 23 * 60));
  } else {
    start = '09:00';
  }
  return { start, end: toTime(Math.min(toMin(start) + 60, 23 * 60 + 59)) };
};

// The fast browser check. The server checks again; this only saves a round trip.
const firstProblem = (rows) => {
  for (let i = 0; i < rows.length; i++) {
    const name = rows[i].title.trim() ? `"${rows[i].title.trim()}"` : `slot ${i + 1}`;
    if (!rows[i].title.trim()) return `${name} needs a title`;
    if (rows[i].slot_end_time <= rows[i].slot_start_time) return `${name}: the end must be after the start`;
  }
  const sorted = [...rows].sort((a, b) => a.slot_start_time.localeCompare(b.slot_start_time));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].slot_start_time < sorted[i - 1].slot_end_time) {
      return `"${sorted[i - 1].title.trim()}" and "${sorted[i].title.trim()}" overlap`;
    }
  }
  return '';
};

let nextKey = 1;

// Lives ONCE, in the app shell. Any page calls openEditor(date) and this panel appears.
export default function ScheduleEditor() {
  const { user } = useAuth();
  const { editingDate, closeEditor } = useScheduleEditor();
  const { fetchDay, saveDay } = useSchedule();
  const { pushToast } = useToast();
  const dialogRef = useRef(null);
  const titleRef = useRef(null);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Opening: show the dialog and load that day fresh from the server into editable rows.
  // A row keeps every field of its slot (its id, routine links), so saving loses nothing.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!editingDate) {
      if (dialog.open) dialog.close();
      return undefined;
    }
    dialog.showModal();
    // Step 5.8: showModal() puts the focus on the first control, but the "Loading" spinner replaces
    // that control a moment later, and the focus then fell out to the page. The title stays, and it
    // says which day is being planned; the next Tab goes on to the first field.
    titleRef.current?.focus();
    let active = true;
    setLoading(true);
    setError('');
    fetchDay(editingDate, { force: true })
      .then((slots) => {
        if (active) setRows(slots.map((slot) => ({ ...slot, key: slot.id })));
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editingDate, fetchDay]);

  if (!editingDate) {
    // The <dialog> must stay in the page even while closed, so the open/close effect has it.
    return <dialog ref={dialogRef} className="editor" aria-label="Schedule editor" />;
  }

  const today = todayIn(user.timezone);
  const edit = (key, field, value) => setRows(rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  const removeRow = (key) => setRows(rows.filter((row) => row.key !== key));

  const addRow = () => {
    const { start, end } = nextSlotTimes(rows, editingDate === today, user.timezone);
    setRows([...rows, { key: `new-${nextKey++}`, slot_start_time: start, slot_end_time: end, title: '', priority: 'medium', status: 'pending' }]);
  };

  const handleSave = async () => {
    const problem = firstProblem(rows);
    if (problem) {
      setError(problem);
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

  const handleCancel = (e) => {
    e?.preventDefault();
    if (!saving) closeEditor(); // closing throws the draft away; nothing was sent
  };

  return (
    <dialog ref={dialogRef} className="editor" aria-labelledby="editor-title" onCancel={handleCancel}>
      {/* tabIndex -1: code can put the focus here (on opening), but Tab does not stop on it. */}
      <h2 id="editor-title" className="editor-title" tabIndex={-1} ref={titleRef}>
        Plan {dayLabel(editingDate, today).toLowerCase()} <span className="editor-date">{formatDay(editingDate)}</span>
      </h2>

      {loading ? (
        <Spinner label="Loading this day…" />
      ) : (
        <>
          {rows.length === 0 && <p className="page-note">No slots yet. Add the first one.</p>}
          <ul className="editor-rows">
            {rows.map((row, i) => (
              <li key={row.key} className="editor-row">
                <input
                  type="time"
                  className="field-input"
                  aria-label={`Slot ${i + 1} start time`}
                  value={row.slot_start_time}
                  onChange={(e) => edit(row.key, 'slot_start_time', e.target.value)}
                />
                <input
                  type="time"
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
                <button
                  type="button"
                  className="editor-remove"
                  aria-label={`Remove slot ${i + 1}`}
                  onClick={() => removeRow(row.key)}
                >
                  <Icon name="close" size={16} />
                </button>
              </li>
            ))}
          </ul>

          <Button variant="secondary" onClick={addRow}>
            Add slot
          </Button>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="editor-foot">
            <Button variant="secondary" disabled={saving} onClick={handleCancel}>
              Cancel
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? 'Saving…' : 'Save day'}
            </Button>
          </div>
        </>
      )}
    </dialog>
  );
}
