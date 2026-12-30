// MapMyDay · client/src/components/wallet/ExpenseForm.jsx
// Add an expense in one line (day and note behind "More"), or edit one with every field open.
// Steps 5.3, UI-13 · Week 5 · docs/design/UI-13-wallet.md

import { useId, useRef, useState } from 'react';
import Button from '../common/Button';
import Input from '../common/Input';
import { dayLabel, formatDay } from '../../utils/dates';
import { amountExample, centsToText, readAmount } from '../../utils/money';

// props:
//   categories   the spend categories, for the select
//   currency     the user's currency ('LKR')
//   defaultDate  the day a new expense starts with;  today: to say it in words
//   expense      the expense to edit; leave out to add a new one
//   onSubmit     async (fields) => the saved expense. Throws an ApiError to show.
//   onDone       (expense) after a save;  onCancel: only for editing
export default function ExpenseForm({ categories, currency, defaultDate, today, expense, onSubmit, onDone, onCancel }) {
  const editing = Boolean(expense);
  const categoryId = useId();
  const noteId = useId();
  const hintId = useId();
  const moreId = useId();
  const formRef = useRef(null);
  const [more, setMore] = useState(false);
  const isOpen = editing || more;

  const startForm = () =>
    editing
      ? { amount: centsToText(expense.amount_cents, currency), category: expense.category ?? '', date: expense.date, note: expense.note }
      : { amount: '', category: '', date: defaultDate, note: '' };
  const [form, setForm] = useState(startForm);
  const [saving, setSaving] = useState(false);
  const isSending = useRef(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Step 5.4: a new form follows the day chosen in the calendar, but keeps what was typed.
  // React's way to "change state when a prop changes": compare with the last value DURING render
  // (no useEffect, so there is no extra render with the old day on screen).
  const [lastDefault, setLastDefault] = useState(defaultDate);
  if (!editing && defaultDate !== lastDefault) {
    setLastDefault(defaultDate);
    setForm({ ...form, date: defaultDate });
  }

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    // The button is not disabled while saving, because a disabled button loses the keyboard focus.
    // So a second press is stopped here. A ref, because it changes at once: `saving` changes only with
    // the next render, and money must never be saved twice.
    if (isSending.current) return;
    setError('');
    // Checked here first, so a typo gets its message at once, without a trip to the server.
    const amount = readAmount(form.amount, currency);
    if (amount.error) {
      setFieldErrors({ amount: amount.error });
      formRef.current.elements.amount.select(); // type, and it is replaced
      return;
    }
    setFieldErrors({});
    isSending.current = true;
    setSaving(true);
    try {
      const saved = await onSubmit({
        amount_cents: amount.cents,
        category: form.category || null, // '' in the select means "Uncategorised"
        date: form.date,
        note: form.note.trim(),
      });
      // Keep the day and the category, so several expenses of one day are fast to add.
      // Only these two are emptied, and only if they were not changed while saving.
      if (!editing) {
        setForm((now) => ({ ...now, amount: now.amount === form.amount ? '' : now.amount, note: now.note === form.note ? '' : now.note }));
      }
      onDone?.(saved);
    } catch (err) {
      setError(err.message);
      const fields = err.fields || {};
      // The server names the field amount_cents; on this form it is the "amount" box.
      setFieldErrors({ ...fields, amount: fields.amount_cents });
      if (fields.date || fields.note) setMore(true); // a message must not be in a closed part
    } finally {
      isSending.current = false;
      setSaving(false);
    }
  };

  return (
    <form
      ref={formRef}
      className={editing ? 'expense-form editing' : 'card expense-form'}
      aria-label={editing ? 'Edit this expense' : 'Add an expense'}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={editing ? 'task-form-grid' : 'quick-add'}>
        {/* type="text", not "number": a number box would turn '1,250.50' into nothing, and some
            phones would round it. inputMode="decimal" still shows the number keyboard. */}
        <Input
          label={`Amount (${currency})`}
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={editing} // the Edit button that was pressed is gone now
          placeholder={amountExample(currency)}
          required
          value={form.amount}
          onChange={update}
          // With an error, Input links the error message instead (sending undefined would remove that link).
          {...(!fieldErrors.amount && { 'aria-describedby': hintId })}
          error={fieldErrors.amount}
        />
        <div className="field">
          <label htmlFor={categoryId} className="field-label">
            Category
          </label>
          <select id={categoryId} className="field-input" name="category" value={form.category} onChange={update}>
            <option value="">Uncategorised</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {fieldErrors.category && <p className="field-error">{fieldErrors.category}</p>}
        </div>
        {!editing && (
          <div className="quick-add-buttons">
            <Button type="submit" aria-disabled={saving}>
              {saving ? 'Adding…' : 'Add'}
            </Button>
            <Button variant="quiet" aria-expanded={more} aria-controls={moreId} onClick={() => setMore(!more)}>
              {more ? 'Less' : 'More'}
              <span className="visually-hidden">: day and note</span>
            </Button>
          </div>
        )}
        <span id={hintId} hidden>
          For example {amountExample(currency)}.
        </span>
      </div>

      <div id={moreId} className="expense-more" hidden={!isOpen}>
        <Input label="Day" name="date" type="date" required value={form.date} onChange={update} error={fieldErrors.date} />
        <div className="field">
          <label htmlFor={noteId} className="field-label">
            Note (optional)
          </label>
          <input id={noteId} className="field-input" name="note" maxLength={200} value={form.note} onChange={update} />
          {fieldErrors.note && <p className="field-error">{fieldErrors.note}</p>}
        </div>
      </div>
      {!editing && categories.length === 0 && <p className="settings-hint">No categories yet. You can add some under Budgets.</p>}
      {/* With the day hidden, another day than today must still be seen before pressing Add. */}
      {!isOpen && form.date && form.date !== today && (
        <p className="settings-hint">
          For {formatDay(form.date)} ({dayLabel(form.date, today).toLowerCase()})
        </p>
      )}

      {editing && (
        <div className="task-form-foot">
          <Button type="submit" aria-disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
          <Button variant="secondary" onClick={() => !saving && onCancel()} aria-disabled={saving}>
            Cancel
          </Button>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
