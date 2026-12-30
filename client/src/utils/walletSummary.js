// MapMyDay · client/src/utils/walletSummary.js
// The Wallet page's numbers, calculated from the month's expenses, budgets and categories. Pure functions.
// Steps 5.3, 5.4 · Week 5 · docs/FILE-STRUCTURE.md

// WHY IN THE BROWSER: the server has GET /api/wallet/summary, but the page already holds the whole
// month's expenses (it lists them). Adding them up here means an added expense changes the totals,
// the bars and the chart in the same moment, with no second request. And Step 5.4's day filter is
// then only "use fewer expenses", not a new request.
// The rules are the same as server/src/services/walletService.js. Amounts are whole cents, so every sum is exact.

import { monthRange } from './dates';

export const NO_CATEGORY = 'none'; // the key of the "Uncategorised" row

// 'near' starts at 80%. spent * 5 >= budget * 4 means "spent >= 80% of budget" without dividing,
// because a division could give 0.7999999 instead of 0.8.
export const budgetState = (spent, budget) => {
  if (budget === null) return 'none';
  if (spent > budget) return 'over';
  if (spent * 5 >= budget * 4) return 'near';
  return 'under';
};

// A whole percent of a total, for the bars and the chart. 0 when there is no total.
export const percentOf = (part, whole) => (whole > 0 ? Math.round((part * 100) / whole) : 0);

// expenses:   [{ amount_cents, category }]  (category: an id, or null)
// budgets:    [{ id, category, amount_cents }]  (this month's)
// categories: [{ id, name }]  (the user's spend categories)
//
// rows: one per spend category, even with nothing spent (so a budget can be set on it), plus
// "Uncategorised" and "Deleted category" only when they have spending. Biggest spending first, then by name.
//   { key, category, name, spent_cents, count, budget_id, budget_cents, remaining_cents, percent, state }
// totals: { spent_cents, in_budget_cents, outside_cents, budget_cents, remaining_cents, over_count, expense_count }
//   in_budget_cents + outside_cents = spent_cents: the money spent in categories that have a budget, and
//   in those without one. So the numbers at the top of the page add up (UI-13).
//   remaining_cents = all budgets minus what was spent IN categories that have a budget (spending with
//   no budget cannot use up a budget). Negative means over in total.
export const summarizeMonth = ({ expenses, budgets, categories }) => {
  const rows = new Map();
  const blank = (key, category, name) => ({ key, category, name, spent_cents: 0, count: 0, budget_id: null, budget_cents: null });

  for (const c of categories) rows.set(c.id, blank(c.id, c.id, c.name));
  for (const e of expenses) {
    const key = e.category ?? NO_CATEGORY;
    // A category that is not in the list: deleted in another tab, very unlikely (the server refuses
    // to delete a category with expenses). Its money still counts.
    if (!rows.has(key)) rows.set(key, blank(key, e.category ?? null, e.category ? 'Deleted category' : 'Uncategorised'));
    const row = rows.get(key);
    row.spent_cents += e.amount_cents;
    row.count += 1;
  }
  for (const b of budgets) {
    const row = rows.get(b.category);
    if (row) Object.assign(row, { budget_id: b.id, budget_cents: b.amount_cents });
  }

  const list = [...rows.values()]
    .map((row) => ({
      ...row,
      remaining_cents: row.budget_cents === null ? null : row.budget_cents - row.spent_cents,
      percent: row.budget_cents === null ? null : percentOf(row.spent_cents, row.budget_cents),
      state: budgetState(row.spent_cents, row.budget_cents),
    }))
    .sort((a, b) => b.spent_cents - a.spent_cents || a.name.localeCompare(b.name));

  const budgeted = list.filter((row) => row.budget_cents !== null);
  const sum = (items, field) => items.reduce((total, row) => total + row[field], 0);
  const budgetTotal = sum(budgeted, 'budget_cents');
  const spentTotal = sum(list, 'spent_cents');
  const inBudget = sum(budgeted, 'spent_cents');

  return {
    rows: list,
    totals: {
      spent_cents: spentTotal,
      in_budget_cents: inBudget,
      outside_cents: spentTotal - inBudget,
      budget_cents: budgetTotal,
      remaining_cents: budgetTotal - inBudget,
      over_count: list.filter((row) => row.state === 'over').length,
      expense_count: expenses.length,
    },
  };
};

// The one bar at the top of the page, as parts of 100: { used, over, left, outside }.
//   used: spent inside the budgets, over: spent more than all budgets together, left: not spent yet,
//   outside: spent in categories without a budget.
export const monthBar = ({ in_budget_cents: spent, budget_cents: budget, outside_cents: outside }) => {
  const whole = Math.max(spent, budget) + outside;
  const part = (cents) => (whole > 0 ? (cents * 100) / whole : 0);
  return {
    used: part(Math.min(spent, budget)),
    over: part(Math.max(0, spent - budget)),
    left: part(Math.max(0, budget - spent)),
    outside: part(outside),
  };
};

// The month's expenses as [{ date, expenses }], newest day first, newest added first inside a day.
// The server already sends them in that order; sorting again keeps an added or edited one in place.
export const groupByDay = (expenses) => {
  const byDay = new Map();
  const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  for (const e of sorted) {
    if (!byDay.has(e.date)) byDay.set(e.date, []);
    byDay.get(e.date).push(e);
  }
  return [...byDay.entries()].map(([date, items]) => ({ date, expenses: items }));
};

// '2026-11' -> '2026-10' or '2026-12'. Year changes included.
export const shiftMonth = (month, by) => {
  const [year, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

// Is this day inside this month? inMonth('2026-11', '2026-11-30') -> true.
export const inMonth = (month, date) => {
  const { start, end } = monthRange(month);
  return date >= start && date <= end;
};

// Step 5.4: each day's total, for the calendar. { '2026-11-03': { spent_cents, count } }.
// Only days with expenses are in it.
export const totalsByDay = (expenses) => {
  const days = {};
  for (const e of expenses) {
    const day = (days[e.date] ??= { spent_cents: 0, count: 0 });
    day.spent_cents += e.amount_cents;
    day.count += 1;
  }
  return days;
};

// How strong a day's colour is in the calendar: 0 (nothing spent) to 4 (the month's biggest day).
// Compared with the biggest day, so one big day does not make every other day look the same.
export const spendLevel = (spent, maxSpent) => (spent <= 0 || maxSpent <= 0 ? 0 : Math.max(1, Math.ceil((spent * 4) / maxSpent)));
