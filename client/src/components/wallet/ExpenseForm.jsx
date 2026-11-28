// MapMyDay · client/src/components/wallet/ExpenseForm.jsx
// The form to add or edit one expense: amount, category, day, note.
// Step 5.3 · Week 5 · docs/FILE-STRUCTURE.md

import { useId, useState } from 'react';
import Button from '../common/Button';
import Input from '../common/Input';
import { amountExample, centsToText, readAmount } from '../../utils/money';

// props:
//   categories   the spend categories, for the select
//   currency     the user's currency ('LKR')
//   defaultDate  the day a new expense starts with
//   expense      the expense to edit; leave out to add a new one
//   onSubmit     async (fields) => the saved expense. Throws an ApiError to show.
//   onDone       (expense) after a save;  onCancel: only for editing
export default function ExpenseForm({ categories, currency, defaultDate, expense, onSubmit, onDone, onCancel }) {
  const editing = Boolean(expense);
  const categoryId = useId();
  const noteId = useId();
  const hintId = useId();

  const startForm = () =>
    editing
      ? { amount: centsToText(expense.amount_cents, currency), category: expense.category ?? '', date: expense.date, note: expense.note }
      : { amount: '', category: '', date: defaultDate, note: '' };
  const [form, setForm] = useState(startForm);
  const [saving, setSaving] = useState(false);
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
    setError('');
    // Checked here first, so a typo gets its message at once, without a trip to the server.
    const amount = readAmount(form.amount, currency);
    if (amount.error) {
      setFieldErrors({ amount: amount.error });
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      const saved = await onSubmit({
        amount_cents: amount.cents,
        category: form.category || null, // '' in the select means "Uncategorised"
        date: form.date,
        note: form.note.trim(),
      });
      // Keep the day and the category, so several expenses of one day are fast to add.
      if (!editing) setForm({ ...form, amount: '', note: '' });
      onDone?.(saved);
    } catch (err) {
      setError(err.message);
      const fields = err.fields || {};
      // The server names the field amount_cents; on this form it is the "amount" box.
      setFieldErrors({ ...fields, amount: fields.amount_cents });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={editing ? 'expense-form editing' : 'card expense-form'} onSubmit={handleSubmit} noValidate>
      {!editing && <h2>Add an expense</h2>}
      <div className="task-form-grid">
        {/* type="text", not "number": a number box would turn '1,250.50' into nothing, and some
            phones would round it. inputMode="decimal" still shows the number keyboard. */}
        <Input
          label={`Amount (${currency})`}
          name="amount"
          inputMode="decimal"
          autoComplete="off"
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
        <Input label="Day" name="date" type="date" required value={form.date} onChange={update} error={fieldErrors.date} />
        <div className="field task-form-wide">
          <label htmlFor={noteId} className="field-label">
            Note (optional)
          </label>
          <input id={noteId} className="field-input" name="note" maxLength={200} value={form.note} onChange={update} />
          {fieldErrors.note && <p className="field-error">{fieldErrors.note}</p>}
        </div>
      </div>
      <p id={hintId} className="settings-hint">
        For example {amountExample(currency)}.
      </p>

      <div className="task-form-foot">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save' : 'Add expense'}
        </Button>
        {editing && (
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
