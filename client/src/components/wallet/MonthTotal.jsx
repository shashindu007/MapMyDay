// MapMyDay · client/src/components/wallet/MonthTotal.jsx
// The month in one sentence and one bar, with numbers that add up.
// UI-13 · docs/design/UI-13-wallet.md

import { countWords } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { monthBar } from '../../utils/walletSummary';

// totals and rows: from summarizeMonth(), for the whole month.
export default function MonthTotal({ totals, rows, currency }) {
  const money = (cents) => formatMoney(cents, currency);
  const bar = monthBar(totals);
  const hasBudget = totals.budget_cents > 0;
  const over = rows.filter((row) => row.state === 'over').map((row) => row.name);

  return (
    <section className="card month-total" aria-label="The month in total">
      <p className="month-spent">
        <strong>{money(totals.spent_cents)}</strong> spent{totals.expense_count > 0 && ` in ${countWords(totals.expense_count, 'expense')}`}
      </p>
      {hasBudget ? (
        <>
          {/* The sentence below says the same, so a screen reader skips the bar. */}
          <div className="month-bar" aria-hidden="true">
            {['used', 'over', 'left', 'outside'].map((part) => bar[part] > 0 && <i key={part} className={`is-${part}`} style={{ flexGrow: bar[part] }} />)}
          </div>
          <p className="month-words">
            <span>
              <i className="month-key is-used" aria-hidden="true" />
              {money(totals.in_budget_cents)} of {money(totals.budget_cents)} used in categories with a budget.
            </span>{' '}
            {totals.outside_cents > 0 && (
              <span>
                <i className="month-key is-outside" aria-hidden="true" />
                {money(totals.outside_cents)} in categories without one.
              </span>
            )}
          </p>
          {over.length > 0 && (
            <p className="month-over">
              Over budget: {over.join(', ')}.
            </p>
          )}
        </>
      ) : (
        <p className="month-words">No budgets for this month. You can set them under Budgets.</p>
      )}
    </section>
  );
}
