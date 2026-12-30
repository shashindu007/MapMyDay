// MapMyDay · client/src/pages/Wallet.jsx
// The month in one sentence, quick add, the calendar, where it went, budgets and expenses.
// Steps 5.3, 5.4, UI-13, UI-15 · Week 5 · docs/FILE-STRUCTURE.md

import { useMemo, useRef, useState } from 'react';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import BudgetList from '../components/wallet/BudgetList';
import ExpenseForm from '../components/wallet/ExpenseForm';
import ExpenseList from '../components/wallet/ExpenseList';
import MonthTotal from '../components/wallet/MonthTotal';
import SpendBars from '../components/wallet/SpendBars';
import SpendingCalendar from '../components/wallet/SpendingCalendar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { WalletProvider, useWallet } from '../context/WalletContext';
import { countWords, formatDay, todayIn } from '../utils/dates';
import { DEFAULT_CURRENCY, formatMoney } from '../utils/money';
import { NO_CATEGORY, inMonth, shiftMonth, summarizeMonth, totalsByDay } from '../utils/walletSummary';

// '2026-11' -> 'November 2026', in the language of the browser.
const monthName = (month) =>
  new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));

const CHART_COLORS = 6; // --chart-1 to --chart-6 in tokens.css

function MonthPicker({ month, thisMonth, onChange }) {
  const nameRef = useRef(null);
  return (
    <div className="wallet-month" role="group" aria-label="Month">
      <Button variant="secondary" onClick={() => onChange(shiftMonth(month, -1))} aria-label={`Previous month, ${monthName(shiftMonth(month, -1))}`}>
        <Icon name="left" />
      </Button>
      {/* aria-live: a screen reader says the new month after a click on ‹ or ›. */}
      <p className="wallet-month-name" aria-live="polite" tabIndex={-1} ref={nameRef}>
        {monthName(month)}
      </p>
      <Button variant="secondary" onClick={() => onChange(shiftMonth(month, 1))} aria-label={`Next month, ${monthName(shiftMonth(month, 1))}`}>
        <Icon name="right" />
      </Button>
      {month !== thisMonth && (
        <Button
          variant="secondary"
          onClick={() => {
            onChange(thisMonth);
            nameRef.current.focus(); // this button goes away
          }}
        >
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
  const calendarRef = useRef(null);
  // The first load is over, so the lists of categories can be offered in the form.
  const [isReady, setIsReady] = useState(false);
  if (!isReady && !loading && !error) setIsReady(true);
  const thisMonth = today.slice(0, 7);
  const money = (cents) => formatMoney(cents, currency);

  // Step 5.4: the chosen calendar day, or null for the whole month. A day of ANOTHER month counts
  // as null, so moving to the next month shows that whole month without any extra code.
  const [selectedDay, setSelectedDay] = useState(null);
  const day = selectedDay && inMonth(month, selectedDay) ? selectedDay : null;

  // Everything below is CALCULATED from the three lists with useMemo. An added expense changes the
  // list, and the totals, the bars and the chart follow in the same render. Choosing a day only
  // changes `day`: the same lists are filtered again, and NO request goes to the server.
  const { rows, totals } = useMemo(() => summarizeMonth({ expenses, budgets, categories }), [expenses, budgets, categories]);
  const dailyTotals = useMemo(() => totalsByDay(expenses), [expenses]);
  const dayExpenses = useMemo(() => (day ? expenses.filter((e) => e.date === day) : expenses), [expenses, day]);
  // Where it went: the day's categories, or the month's.
  const view = useMemo(
    () => (day ? summarizeMonth({ expenses: dayExpenses, budgets, categories }) : { rows, totals }),
    [day, dayExpenses, budgets, categories, rows, totals],
  );
  // The budgets: a budget is for a MONTH, so its bar and state stay the month's (a day cannot be
  // "over budget"). With a day chosen, only the categories spent on that day are listed, each with
  // what that day added.
  const budgetRows = useMemo(() => {
    if (!day) return rows;
    const spentThatDay = new Map(view.rows.filter((r) => r.spent_cents > 0).map((r) => [r.key, r.spent_cents]));
    return rows.filter((r) => spentThatDay.has(r.key)).map((r) => ({ ...r, day_spent_cents: spentThatDay.get(r.key) }));
  }, [day, rows, view]);

  // One colour per category, from the theme (--chart-1..6), so it is readable in light and dark.
  // It goes by the category's place in the A-to-Z list, so it does not change when amounts change.
  // "Uncategorised" and a deleted category are grey.
  const colorOf = useMemo(() => {
    const index = new Map(categories.map((c, i) => [c.id, i]));
    return (row) => (row.key === NO_CATEGORY || !index.has(row.key) ? 'var(--text-muted)' : `var(--chart-${(index.get(row.key) % CHART_COLORS) + 1})`);
  }, [categories]);

  const viewSpent = view.totals.spent_cents;
  // 'Tuesday, 3 November' or 'November 2026': what the chart, budgets and list are showing.
  const shown = day ? formatDay(day) : monthName(month);

  // A new expense starts on the chosen day, else today in this month, else the 1st of the month.
  const defaultDate = day ?? (month === thisMonth ? today : `${month}-01`);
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

  // The form is above the parts that load, and stays: an amount that is typed already must not be lost
  // when the user looks at another month.
  const form = isReady && (
    <ExpenseForm categories={categories} currency={currency} defaultDate={defaultDate} today={today} onSubmit={addExpense} onDone={handleAdded} />
  );

  if (error || loading) {
    return (
      <section className="page">
        {head}
        {form}
        {error ? (
          <LoadError what={monthName(month)} error={error} onRetry={reload} />
        ) : (
          <Spinner label={`Loading ${monthName(month)}…`}>
            {!isReady && <Blank rem={9.5} />}
            <Blank rem={7} />
            <div className="wallet-grid">
              <Blank rem={27.5} className="spend-cal-card" />
              <Blank rem={13} className="spend-bars-card" />
              <Blank rem={19} className="budget-card" />
              <Blank rem={20} className="expense-section" />
            </div>
          </Spinner>
        )}
      </section>
    );
  }

  return (
    <section className="page">
      {head}
      {form}

      <MonthTotal totals={totals} rows={rows} currency={currency} />

      {/* aria-live: after a click on a day, a screen reader says what the page now shows. */}
      <div className="wallet-filter" aria-live="polite">
        {day ? (
          <>
            <p>
              Showing <strong>{shown}</strong>: {money(viewSpent)} in {countWords(view.totals.expense_count, 'expense')}.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedDay(null);
                calendarRef.current?.querySelector('button[tabindex="0"]')?.focus(); // this button goes away
              }}
            >
              Show the whole month
            </Button>
          </>
        ) : (
          <p className="visually-hidden">Showing the whole of {shown}.</p>
        )}
      </div>

      <div className="wallet-grid" ref={calendarRef}>
        <SpendingCalendar month={month} today={today} totals={dailyTotals} selectedDay={day} onSelect={setSelectedDay} currency={currency} />

        <SpendBars
          title={day ? `Where it went on ${shown}` : 'Where it went'}
          rows={view.rows}
          total={viewSpent}
          colorOf={colorOf}
          currency={currency}
          emptyText={day ? `Nothing spent on ${shown}.` : `Nothing spent in ${shown} yet.`}
        />

        <BudgetList rows={budgetRows} colorOf={colorOf} currency={currency} month={month} day={day} />
        <ExpenseList
          expenses={dayExpenses}
          categories={categories}
          currency={currency}
          today={today}
          emptyText={day ? `No expenses on ${shown}` : `No expenses in ${shown} yet`}
          onAdd={() => document.querySelector('.expense-form input[name="amount"]').focus()}
        />
      </div>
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
