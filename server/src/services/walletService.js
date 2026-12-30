// MapMyDay · server/src/services/walletService.js
// Month summary: totals by aggregation, joined with budgets.
// Step 5.2 · Week 5 · docs/FILE-STRUCTURE.md

const Budget = require('../models/Budget');
const Category = require('../models/Category');
const Expense = require('../models/Expense');
const { monthRange } = require('../utils/dates');
const { toObjectId } = require('./statsService');

// Like the analytics in Step 4.3, nothing here is stored: every total is added up from the
// expenses themselves when asked, so a total can never disagree with the list.
// All amounts are whole numbers of cents, so every sum below is exact.

// 'near' starts at 80% of the budget (UI-13: at 90% there was little time left to react). Whole numbers
// only: spent * 5 >= budget * 4 means spent >= 80% of budget, without dividing (a division could give
// 0.7999999 instead of 0.8). The same rule as in client/src/utils/walletSummary.js.
const budgetState = (spent, budget) => {
  if (budget === null) return 'none'; // spending with no budget set
  if (spent > budget) return 'over';
  if (spent * 5 >= budget * 4) return 'near';
  return 'under';
};

// One row per category that has spending or a budget this month:
//   { category, name, color, spent_cents, count, budget_id, budget_cents, remaining_cents, percent, state }
// Expenses with no category share one row: category null, name 'Uncategorised'. It never has a budget.
// Totals:
//   spent_cents      everything spent this month
//   budget_cents     all budgets added up
//   remaining_cents  budget_cents minus what was spent IN categories that have a budget
//                    (spending with no budget cannot use up a budget). Negative = over in total.
//   over_count       how many categories are over their budget
const monthSummary = async (userId, period) => {
  const { start, end } = monthRange(period);

  const [spending, budgets] = await Promise.all([
    // 1. The database adds up the month's expenses per category: one small row per category,
    //    not every expense sent to Node. Uses the { user, date } index.
    //    aggregate() does not convert the text id, so toObjectId (see statsService.js).
    Expense.aggregate([
      { $match: { user: toObjectId(userId), date: { $gte: start, $lte: end } } },
      { $group: { _id: '$category', spent_cents: { $sum: '$amount_cents' }, count: { $sum: 1 } } },
    ]),
    // 2. The month's budgets: at most one per category, so always a short list.
    Budget.find({ user: userId, period }).lean(),
  ]);

  // 3. The names and colours of every category that appears, in one query.
  const ids = [...spending.map((row) => row._id), ...budgets.map((b) => b.category)].filter(Boolean);
  const categories = await Category.find({ _id: { $in: ids }, user: userId }).lean();
  const categoryById = new Map(categories.map((c) => [String(c._id), c]));

  // 4. Join them in JavaScript, by category id. 'none' is the key for "no category".
  const rows = new Map();
  const rowFor = (categoryId) => {
    const key = categoryId ? String(categoryId) : 'none';
    if (!rows.has(key)) {
      const category = categoryId ? categoryById.get(key) : null;
      rows.set(key, {
        category: categoryId ? key : null,
        // A category can only be deleted when it has no expenses (categoryController), so a
        // missing one is very unlikely. Show it anyway instead of losing its money from the totals.
        name: category ? category.name : categoryId ? 'Deleted category' : 'Uncategorised',
        color: category ? category.color : '#9CA3AF',
        spent_cents: 0,
        count: 0,
        budget_id: null,
        budget_cents: null,
      });
    }
    return rows.get(key);
  };
  for (const { _id, spent_cents, count } of spending) Object.assign(rowFor(_id), { spent_cents, count });
  for (const budget of budgets) Object.assign(rowFor(budget.category), { budget_id: String(budget._id), budget_cents: budget.amount_cents });

  const list = [...rows.values()]
    .map((row) => ({
      ...row,
      remaining_cents: row.budget_cents === null ? null : row.budget_cents - row.spent_cents,
      // For the bar's width. Rounded to a whole percent; can be over 100.
      percent: row.budget_cents === null ? null : Math.round((row.spent_cents * 100) / row.budget_cents),
      state: budgetState(row.spent_cents, row.budget_cents),
    }))
    // Biggest spending first, then by name, so the order never jumps between two loads.
    .sort((a, b) => b.spent_cents - a.spent_cents || a.name.localeCompare(b.name));

  const budgeted = list.filter((row) => row.budget_cents !== null);
  const sum = (items, field) => items.reduce((total, row) => total + row[field], 0);
  const budgetTotal = sum(budgeted, 'budget_cents');

  return {
    period,
    from: start,
    to: end,
    totals: {
      spent_cents: sum(list, 'spent_cents'),
      budget_cents: budgetTotal,
      remaining_cents: budgetTotal - sum(budgeted, 'spent_cents'),
      over_count: list.filter((row) => row.state === 'over').length,
      expense_count: sum(list, 'count'),
    },
    categories: list,
  };
};

// One day's spending: { date, spent_cents, count }. For "today's spending" on the Today page.
const daySpend = async (userId, date) => {
  const [result] = await Expense.aggregate([
    { $match: { user: toObjectId(userId), date } },
    { $group: { _id: null, spent_cents: { $sum: '$amount_cents' }, count: { $sum: 1 } } },
  ]);
  // No expenses: the pipeline returns nothing at all, not a row of zeros.
  return { date, spent_cents: result?.spent_cents ?? 0, count: result?.count ?? 0 };
};

module.exports = { monthSummary, daySpend, budgetState };
