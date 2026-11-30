// MapMyDay · client/src/components/wallet/BudgetList.jsx
// One row per spend category: spent, budget, a bar coloured by state, and the budget set inline.
// Step 5.3 · Week 5 · docs/FILE-STRUCTURE.md

import { useState } from 'react';
import Button from '../common/Button';
import Input from '../common/Input';
import { useToast } from '../../context/ToastContext';
import { useWallet } from '../../context/WalletContext';
import { centsToText, formatMoney, readAmount } from '../../utils/money';

// The state in words too, not only in colour: someone who cannot tell red from green still knows.
const STATE_TEXT = { under: 'Under budget', near: 'Near the limit', over: 'Over budget' };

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

function BudgetRow({ row, color, currency, editing, onEdit, onClose }) {
  const { removeBudget, removeCategory } = useWallet();
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);
  const money = (cents) => formatMoney(cents, currency);
  const hasBudget = row.budget_cents !== null;
  const isCategory = row.category !== null && row.name !== 'Deleted category';

  const run = async (action, done) => {
    setBusy(true);
    try {
      await action();
      pushToast(done, 'success');
    } catch (err) {
      // 409 from the server: the category still has expenses. Its message says what to do.
      pushToast(err.message, 'error');
    } finally {
      setBusy(false); // a deleted category's row is gone by now; React ignores this then
    }
  };

  let line;
  if (!hasBudget) line = `${money(row.spent_cents)} spent · no budget`;
  else if (row.state === 'over') line = `${money(row.spent_cents)} of ${money(row.budget_cents)} · ${money(-row.remaining_cents)} over`;
  else line = `${money(row.spent_cents)} of ${money(row.budget_cents)} · ${money(row.remaining_cents)} left`;

  return (
    <li className="budget-row">
      <div className="budget-head">
        <span className="budget-dot" style={{ background: color }} aria-hidden="true" />
        <strong className="budget-name">{row.name}</strong>
        {hasBudget && <span className={`badge budget-badge-${row.state}`}>{`${STATE_TEXT[row.state]} · ${row.percent}%`}</span>}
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
            <Button variant="secondary" onClick={onEdit} disabled={busy}>
              {hasBudget ? 'Change budget' : 'Set budget'}
            </Button>
            {hasBudget && (
              <Button variant="secondary" disabled={busy} onClick={() => run(() => removeBudget(row.budget_id), `Budget removed: ${row.name}`)}>
                Remove budget
              </Button>
            )}
            {/* Only a category with no expenses can go (the server checks every month, not just this one). */}
            {row.count === 0 && (
              <Button variant="secondary" disabled={busy} onClick={() => run(() => removeCategory(row.category), `Category deleted: ${row.name}`)}>
                Delete category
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
      <Button type="submit" variant="secondary" disabled={saving}>
        {saving ? 'Adding…' : 'Add category'}
      </Button>
    </form>
  );
}

// rows: from summarizeMonth. colorOf(row): the row's colour, the same as in the chart.
// day: the calendar day chosen in Step 5.4, or null. Then rows holds only that day's categories.
export default function BudgetList({ rows, colorOf, currency, day = null }) {
  // Only one editor open at a time: the key of its row.
  const [editingKey, setEditingKey] = useState(null);

  return (
    <section className="card budget-card" aria-labelledby="budgets-title">
      <h2 id="budgets-title" className="chart-title">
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
              editing={editingKey === row.key}
              onEdit={() => setEditingKey(row.key)}
              onClose={() => setEditingKey(null)}
            />
          ))}
        </ul>
      )}
      <NewCategoryForm />
    </section>
  );
}
