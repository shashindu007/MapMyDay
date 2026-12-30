// MapMyDay · client/src/components/wallet/ExpenseList.jsx
// The month's expenses by day, newest first, with edit in place and delete (with Undo).
// Steps 5.3, UI-13, UI-15 · Week 5 · docs/FILE-STRUCTURE.md

import { useEffect, useRef, useState } from 'react';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import { useToast } from '../../context/ToastContext';
import { useWallet } from '../../context/WalletContext';
import useUndo from '../../hooks/useUndo';
import { dayLabel, formatDay } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { groupByDay } from '../../utils/walletSummary';
import ExpenseForm from './ExpenseForm';

// props: expenses (the month's), categories, currency, today, emptyText, onAdd (goes to the form)
export default function ExpenseList({ expenses, categories, currency, today, emptyText, onAdd }) {
  const { editExpense, removeExpense, restoreExpense } = useWallet();
  const { pushToast } = useToast();
  const offerUndo = useUndo();
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const sectionRef = useRef(null);
  const headingRef = useRef(null);
  const focusNext = useRef(null); // after the form is closed or a row is deleted: where the focus goes

  const nameOf = new Map(categories.map((c) => [c.id, c.name]));
  const categoryName = (id) => (id ? (nameOf.get(id) ?? 'Deleted category') : 'Uncategorised');
  const groups = groupByDay(expenses);

  // The control that had the focus is gone: the form after Save or Cancel, the row after a delete.
  // The focus goes to the row's Edit button, or to the heading if the row is not in this list any more.
  useEffect(() => {
    if (!focusNext.current) return;
    const row = sectionRef.current?.querySelector(`[data-expense="${focusNext.current}"] button`);
    focusNext.current = null;
    (row ?? headingRef.current)?.focus();
  }, [editingId, deletingId]);

  // No question first: Undo brings the expense back, and that is one press less for everybody.
  const handleDelete = async (expense) => {
    if (deletingId) return;
    setDeletingId(expense.id);
    try {
      await removeExpense(expense.id);
      offerUndo(`Deleted: ${formatMoney(expense.amount_cents, currency)}, ${categoryName(expense.category)}`, () => restoreExpense(expense), 'The expense is back');
      focusNext.current = expense.id;
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const closeForm = (id) => {
    focusNext.current = id;
    setEditingId(null);
  };

  const handleEdited = (expense) => {
    closeForm(expense.id);
    pushToast(`Saved: ${formatMoney(expense.amount_cents, currency)}`, 'success');
  };

  return (
    <section ref={sectionRef} className="expense-section" aria-labelledby="expenses-title">
      {/* tabIndex -1: code can put the focus here (after a delete), but Tab does not stop on it. */}
      <h2 id="expenses-title" className="chart-section" tabIndex={-1} ref={headingRef}>
        Expenses <span className="task-group-date">{expenses.length}</span>
      </h2>

      {groups.length === 0 ? (
        <EmptyState as="h3" seed="expenses" title={emptyText} text="An amount is enough. The day and a note are behind More.">
          <Button variant="secondary" onClick={onAdd}>
            Add an expense
          </Button>
        </EmptyState>
      ) : (
        groups.map((group) => (
          <section key={group.date} className="task-group">
            <h3 className="task-group-title">
              {dayLabel(group.date, today)} <span className="task-group-date">{formatDay(group.date)}</span>
            </h3>
            <ul className="task-list">
              {group.expenses.map((expense) =>
                editingId === expense.id ? (
                  <li key={expense.id} className="task-card">
                    <ExpenseForm
                      categories={categories}
                      currency={currency}
                      today={today}
                      expense={expense}
                      onSubmit={(fields) => editExpense(expense.id, fields)}
                      onDone={handleEdited}
                      onCancel={() => closeForm(expense.id)}
                    />
                  </li>
                ) : (
                  <li key={expense.id} className="task-card" data-expense={expense.id}>
                    <div className="task-body">
                      <p className="task-title">
                        <strong className="expense-amount">{formatMoney(expense.amount_cents, currency)}</strong>{' '}
                        <span className="badge">{categoryName(expense.category)}</span>
                      </p>
                      {expense.note && <p className="task-description">{expense.note}</p>}
                    </div>
                    <div className="task-actions">
                      {/* aria-label: "Edit" alone, ten times, would not say WHICH expense. */}
                      <Button variant="secondary" onClick={() => setEditingId(expense.id)} aria-label={`Edit ${formatMoney(expense.amount_cents, currency)}, ${categoryName(expense.category)}`}>
                        Edit
                      </Button>
                      <Button variant="quiet" onClick={() => handleDelete(expense)} aria-disabled={deletingId === expense.id} aria-label={`Delete ${formatMoney(expense.amount_cents, currency)}, ${categoryName(expense.category)}`}>
                        Delete
                      </Button>
                    </div>
                  </li>
                ),
              )}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}
