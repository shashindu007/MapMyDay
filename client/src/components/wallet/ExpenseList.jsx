// MapMyDay · client/src/components/wallet/ExpenseList.jsx
// The month's expenses by day, newest first, with edit in place and delete (confirm dialog, then a toast).
// Step 5.3 · Week 5 · docs/FILE-STRUCTURE.md

import { useEffect, useRef, useState } from 'react';
import Button from '../common/Button';
import ConfirmDialog from '../common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { useWallet } from '../../context/WalletContext';
import { dayLabel, formatDay } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { groupByDay } from '../../utils/walletSummary';
import ExpenseForm from './ExpenseForm';

// props: expenses (the month's), categories, currency, today, emptyText
export default function ExpenseList({ expenses, categories, currency, today, emptyText }) {
  const { editExpense, removeExpense } = useWallet();
  const { pushToast } = useToast();
  const [editingId, setEditingId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const headingRef = useRef(null);
  const focusHeadingNext = useRef(false);

  const nameOf = new Map(categories.map((c) => [c.id, c.name]));
  const categoryName = (id) => (id ? (nameOf.get(id) ?? 'Deleted category') : 'Uncategorised');
  const groups = groupByDay(expenses);

  // After a delete, the button that opened the dialog is gone with its row. Put the focus on the
  // heading, so a keyboard user stays here (the same idea as the Tasks page). It must wait until the
  // dialog has closed: an open modal dialog does not let the focus leave it.
  useEffect(() => {
    if (!toDelete && focusHeadingNext.current) {
      focusHeadingNext.current = false;
      headingRef.current?.focus();
    }
  }, [toDelete]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await removeExpense(toDelete.id);
      pushToast('Expense deleted', 'success');
      focusHeadingNext.current = true;
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const handleEdited = (expense) => {
    setEditingId(null);
    pushToast(`Saved: ${formatMoney(expense.amount_cents, currency)}`, 'success');
  };

  return (
    <section className="expense-section" aria-labelledby="expenses-title">
      {/* tabIndex -1: code can put the focus here (after a delete), but Tab does not stop on it. */}
      <h2 id="expenses-title" className="chart-section" tabIndex={-1} ref={headingRef}>
        Expenses <span className="task-group-date">{expenses.length}</span>
      </h2>

      {groups.length === 0 ? (
        <div className="card tasks-empty">
          <p>{emptyText}</p>
        </div>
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
                      expense={expense}
                      onSubmit={(fields) => editExpense(expense.id, fields)}
                      onDone={handleEdited}
                      onCancel={() => setEditingId(null)}
                    />
                  </li>
                ) : (
                  <li key={expense.id} className="task-card">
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
                      <Button variant="danger" onClick={() => setToDelete(expense)} aria-label={`Delete ${formatMoney(expense.amount_cents, currency)}, ${categoryName(expense.category)}`}>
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

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this expense?"
        message={toDelete ? `${formatMoney(toDelete.amount_cents, currency)} (${categoryName(toDelete.category)}) on ${formatDay(toDelete.date)} will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
