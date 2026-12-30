// MapMyDay · client/src/components/wallet/BudgetList.jsx
// One row per spend category: spent, budget, a bar and words for its state, and the budget set inline.
// Steps 5.3, UI-13 · Week 5 · docs/FILE-STRUCTURE.md

import { useEffect, useRef, useState } from 'react';
import Button from '../common/Button';
import ConfirmDialog from '../common/ConfirmDialog';
import Input from '../common/Input';
import { useToast } from '../../context/ToastContext';
import { useWallet } from '../../context/WalletContext';
import useUndo from '../../hooks/useUndo';
import { centsToText, formatMoney, readAmount } from '../../utils/money';

// The state in words too, not only in colour: someone who cannot tell red from green still knows.
const stateWords = (row, money) => {
  if (row.state === 'over') return `Over by ${money(-row.remaining_cents)}`;
  return `${row.state === 'near' ? 'Near the limit' : 'Under budget'}, ${row.percent}% used`;
};

// The inline "set a budget" box, in place of the row's buttons while it is open.
function BudgetEditor({ row, currency, onClose }) {
  const { saveBudget } = useWallet();
  const { pushToast } = useToast();
  const [text, setText] = useState(row.budget_cents === null ? '' : centsToText(row.budget_cents, currency));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = readAmount(text, currency);
    if (amount.error) {
      setError(amount.error);
      return;
    }
    setSaving(true);
    try {
      await saveBudget(row.category, amount.cents);
      pushToast(`Budget for ${row.name}: ${formatMoney(amount.cents, currency)}`, 'success');
      onClose();
    } catch (err) {
      setError(err.fields?.amount_cents || err.message);
      setSaving(false);
    }
  };

  // Escape closes the box without saving, like any other small editor.
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && !saving) onClose();
  };

  return (
    <form className="budget-edit" onSubmit={handleSubmit} onKeyDown={onKeyDown} noValidate>
      <Input
        label={`Monthly budget for ${row.name} (${currency})`}
        inputMode="decimal"
        autoComplete="off"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={error}
      />
      <div className="task-actions">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save budget'}
        </Button>
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

// month: the budget's month, for its Undo. onDelete: asks first, because that cannot be undone.
function BudgetRow({ row, color, currency, month, editing, onEdit, onClose, onDelete }) {
  const { removeBudget, restoreBudget } = useWallet();
  const { pushToast } = useToast();
  const offerUndo = useUndo();
  const editRef = useRef(null);
  const wasEditing = useRef(false);
  const [busy, setBusy] = useState(false);
  const money = (cents) => formatMoney(cents, currency);
  const hasBudget = row.budget_cents !== null;
  const isCategory = row.category !== null && row.name !== 'Deleted category';

  // The box for the budget is closed, and with it the control that had the focus.
  useEffect(() => {
    if (wasEditing.current && !editing) editRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const handleRemove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await removeBudget(row.budget_id);
      const old = { category: row.category, period: month, amount_cents: row.budget_cents };
      offerUndo(`Budget removed: ${row.name}`, () => restoreBudget(old), `The budget for ${row.name} is back`);
      editRef.current?.focus(); // the Remove button goes away with the budget
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  let line;
  if (!hasBudget) line = `${money(row.spent_cents)} spent · no budget`;
  else if (row.state === 'over') line = `${money(row.spent_cents)} of ${money(row.budget_cents)}`; // the badge says by how much
  else line = `${money(row.spent_cents)} of ${money(row.budget_cents)} · ${money(row.remaining_cents)} left`;

  return (
    <li className="budget-row">
      <div className="budget-head">
        <span className="budget-dot" style={{ background: color }} aria-hidden="true" />
        <strong className="budget-name">{row.name}</strong>
        {hasBudget && <span className={`badge budget-badge-${row.state}`}>{stateWords(row, money)}</span>}
      </div>
      {/* Step 5.4: with a day chosen, what THAT day added. The line below stays the whole month's. */}
      {row.day_spent_cents !== undefined && <p className="budget-day">{money(row.day_spent_cents)} on this day</p>}
      <p className="budget-line">{hasBudget || row.day_spent_cents !== undefined ? `This month: ${line}` : line}</p>
      {/* The bar only repeats the line above, so a screen reader skips it. Never wider than the box. */}
      {hasBudget && (
        <div className="progress" aria-hidden="true">
          <div className={`progress-fill budget-fill-${row.state}`} style={{ width: `${Math.min(100, row.percent)}%` }} />
        </div>
      )}

      {editing ? (
        <BudgetEditor row={row} currency={currency} onClose={onClose} />
      ) : (
        isCategory && (
          <div className="task-actions budget-actions">
            {/* The hidden words say WHICH budget: the same button is in every row. */}
            <button ref={editRef} type="button" className="btn btn-secondary" onClick={onEdit}>
              {hasBudget ? 'Change budget' : 'Set budget'}
              <span className="visually-hidden"> for {row.name}</span>
            </button>
            {hasBudget && (
              <Button variant="quiet" aria-disabled={busy} onClick={handleRemove}>
                Remove<span className="visually-hidden"> the budget for {row.name}</span>
              </Button>
            )}
            {/* Only a category with no expenses can go (the server checks every month, not just this one). */}
            {row.count === 0 && (
              <Button variant="quiet" onClick={onDelete}>
                Delete category<span className="visually-hidden"> {row.name}</span>
              </Button>
            )}
          </div>
        )
      )}
    </li>
  );
}

function NewCategoryForm() {
  const { addCategory } = useWallet();
  const { pushToast } = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!name.trim()) {
      setError('Give the category a name');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const category = await addCategory(name.trim());
      setName('');
      pushToast(`Category added: ${category.name}`, 'success');
    } catch (err) {
      setError(err.fields?.name || err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="budget-new" onSubmit={handleSubmit} noValidate>
      <Input label="New spending category" maxLength={100} placeholder="Food, Transport, Bills…" value={name} onChange={(e) => setName(e.target.value)} error={error} />
      <Button type="submit" variant="secondary" aria-disabled={saving}>
        {saving ? 'Adding…' : 'Add category'}
      </Button>
    </form>
  );
}

// rows: from summarizeMonth. colorOf(row): the row's colour, the same as in the chart.
// day: the calendar day chosen in Step 5.4, or null. Then rows holds only that day's categories.
export default function BudgetList({ rows, colorOf, currency, month, day = null }) {
  const { removeCategory } = useWallet();
  const { pushToast } = useToast();
  // Only one editor open at a time: the key of its row.
  const [editingKey, setEditingKey] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const headingRef = useRef(null);
  const isDeleted = useRef(false);

  // The row is gone, so the focus goes to the heading. After the dialog has closed: an open modal
  // dialog does not let the focus leave it.
  useEffect(() => {
    if (!toDelete && isDeleted.current) {
      isDeleted.current = false;
      headingRef.current?.focus();
    }
  }, [toDelete]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await removeCategory(toDelete.category);
      pushToast(`Category deleted: ${toDelete.name}`, 'success');
      isDeleted.current = true;
    } catch (err) {
      // 409 from the server: the category still has expenses in another month. Its message says what to do.
      pushToast(err.message, 'error');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <section className="card budget-card" aria-labelledby="budgets-title">
      <h2 id="budgets-title" className="chart-title" tabIndex={-1} ref={headingRef}>
        Budgets
      </h2>
      {rows.length === 0 ? (
        <p className="chart-empty">
          {day ? 'Nothing spent on this day.' : 'No spending categories yet. Add one below, then give it a monthly budget.'}
        </p>
      ) : (
        <ul className="budget-list">
          {rows.map((row) => (
            <BudgetRow
              key={row.key}
              row={row}
              color={colorOf(row)}
              currency={currency}
              month={month}
              editing={editingKey === row.key}
              onEdit={() => setEditingKey(row.key)}
              onClose={() => setEditingKey(null)}
              onDelete={() => setToDelete(row)}
            />
          ))}
        </ul>
      )}
      <NewCategoryForm />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this category?"
        message={toDelete ? `"${toDelete.name}" and its budgets of every month will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
