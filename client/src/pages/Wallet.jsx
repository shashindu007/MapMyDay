// MapMyDay · client/src/pages/Wallet.jsx
// Month totals, budget bars, doughnut chart, expense list.
// Steps 5.3, 5.4 · Week 5 · docs/FILE-STRUCTURE.md

import { useMemo } from 'react';
import { Doughnut } from 'react-chartjs-2';
import Button from '../components/common/Button';
import ChartCard, { StatTile } from '../components/common/ChartCard';
import Spinner from '../components/common/Spinner';
import BudgetList from '../components/wallet/BudgetList';
import ExpenseForm from '../components/wallet/ExpenseForm';
import ExpenseList from '../components/wallet/ExpenseList';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { WalletProvider, useWallet } from '../context/WalletContext';
import useChartColors, { baseOptions } from '../hooks/useChartColors';
import { formatDay, todayIn } from '../utils/dates';
import { DEFAULT_CURRENCY, formatMoney } from '../utils/money';
import { NO_CATEGORY, inMonth, percentOf, shiftMonth, summarizeMonth } from '../utils/walletSummary';

// '2026-11' -> 'November 2026', in the language of the browser.
const monthName = (month) =>
  new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));

function MonthPicker({ month, thisMonth, onChange }) {
  return (
    <div className="wallet-month" role="group" aria-label="Month">
      <Button variant="secondary" onClick={() => onChange(shiftMonth(month, -1))} aria-label={`Previous month, ${monthName(shiftMonth(month, -1))}`}>
        ‹
      </Button>
      {/* aria-live: a screen reader says the new month after a click on ‹ or ›. */}
      <p className="wallet-month-name" aria-live="polite">
        {monthName(month)}
      </p>
      <Button variant="secondary" onClick={() => onChange(shiftMonth(month, 1))} aria-label={`Next month, ${monthName(shiftMonth(month, 1))}`}>
        ›
      </Button>
      {month !== thisMonth && (
        <Button variant="secondary" onClick={() => onChange(thisMonth)}>
          This month
        </Button>
      )}
    </div>
  );
}

function WalletView({ today, currency }) {
  const wallet = useWallet();
  const { month, setMonth, expenses, budgets, categories, loading, error, reload, addExpense } = wallet;
  const { pushToast } = useToast();
  const colors = useChartColors();
  const thisMonth = today.slice(0, 7);
  const money = (cents) => formatMoney(cents, currency);

  // Everything below is CALCULATED from the three lists. An added expense changes the list,
  // and the totals, the bars and the chart follow in the same render.
  const { rows, totals } = useMemo(() => summarizeMonth({ expenses, budgets, categories }), [expenses, budgets, categories]);

  // One colour per category, from the theme (--chart-1..6), so it is readable in light and dark.
  // It goes by the category's place in the A-to-Z list, so it does not change when amounts change.
  // "Uncategorised" and a deleted category are grey.
  const colorOf = useMemo(() => {
    const index = new Map(categories.map((c, i) => [c.id, i]));
    return (row) => (row.key === NO_CATEGORY || !index.has(row.key) ? colors.muted : colors.series[index.get(row.key) % colors.series.length]);
  }, [categories, colors]);

  const spentRows = rows.filter((row) => row.spent_cents > 0);

  // A new expense starts on today in this month, or on the 1st in any other month.
  const defaultDate = month === thisMonth ? today : `${month}-01`;
  const handleAdded = (expense) => {
    const text = inMonth(month, expense.date)
      ? `Expense added: ${money(expense.amount_cents)}`
      : `Saved for ${formatDay(expense.date)}, which is in another month, so it is not in this list.`;
    pushToast(text, 'success');
  };

  const head = (
    <div className="page-head">
      <div>
        <h1>Wallet</h1>
        <p className="page-note">What you spent, and what is left of your budgets. Amounts in {currency}.</p>
      </div>
      <MonthPicker month={month} thisMonth={thisMonth} onChange={setMonth} />
    </div>
  );

  if (error) {
    return (
      <section className="page">
        {head}
        <div className="card tasks-empty">
          <p className="form-error" role="alert">
            {error}
          </p>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      </section>
    );
  }
  if (loading) {
    return (
      <section className="page">
        {head}
        <Spinner label={`Loading ${monthName(month)}…`} />
      </section>
    );
  }

  const left = totals.remaining_cents;
  return (
    <section className="page">
      {head}

      <div className="stat-grid wallet-stats">
        <StatTile label="Spent" value={money(totals.spent_cents)} note={`${totals.expense_count} ${totals.expense_count === 1 ? 'expense' : 'expenses'}`} />
        <StatTile label="Budget" value={money(totals.budget_cents)} note={totals.budget_cents === 0 ? 'No budgets set' : null} />
        <StatTile label={left < 0 ? 'Over in total' : 'Left'} value={money(Math.abs(left))} note="Of the categories with a budget" />
        <StatTile label="Categories over budget" value={totals.over_count} />
      </div>

      <ExpenseForm categories={categories} currency={currency} defaultDate={defaultDate} onSubmit={addExpense} onDone={handleAdded} />

      <div className="chart-grid wallet-grid">
        <ChartCard
          title="Where it went"
          empty={spentRows.length === 0}
          emptyText={`Nothing spent in ${monthName(month)} yet.`}
          summary={`Doughnut chart of ${money(totals.spent_cents)} by category. ${spentRows
            .slice(0, 3)
            .map((r) => `${r.name} ${percentOf(r.spent_cents, totals.spent_cents)}%`)
            .join(', ')}.`}
          columns={['Category', 'Spent', 'Share']}
          rows={spentRows.map((r) => [r.name, money(r.spent_cents), `${percentOf(r.spent_cents, totals.spent_cents)}%`])}
        >
          <Doughnut
            data={{
              labels: spentRows.map((r) => r.name),
              datasets: [
                {
                  data: spentRows.map((r) => r.spent_cents),
                  backgroundColor: spentRows.map(colorOf),
                  borderColor: colors.surface, // a thin gap between the slices, in the card's colour
                  borderWidth: 2,
                },
              ],
            }}
            options={{
              ...baseOptions(colors, { scales: false }),
              plugins: {
                legend: { position: 'bottom', labels: { color: colors.muted } },
                tooltip: {
                  // "Food: LKR 9,000.00 (71%)", not the raw cents.
                  callbacks: { label: (item) => `${item.label}: ${money(item.raw)} (${percentOf(item.raw, totals.spent_cents)}%)` },
                },
              },
            }}
          />
        </ChartCard>

        <BudgetList rows={rows} colorOf={colorOf} currency={currency} />
      </div>

      <ExpenseList expenses={expenses} categories={categories} currency={currency} today={today} emptyText={`No expenses in ${monthName(month)} yet.`} />
    </section>
  );
}

export default function Wallet() {
  const { user } = useAuth();
  const today = todayIn(user.timezone);
  // A user saved before Step 5.2 may have no currency in the browser yet; the server sends one on the next load.
  const currency = user.currency ?? DEFAULT_CURRENCY;
  // The provider lives only on this page: leaving the Wallet drops the month, and coming back loads it fresh.
  return (
    <WalletProvider initialMonth={today.slice(0, 7)}>
      <WalletView today={today} currency={currency} />
    </WalletProvider>
  );
}
