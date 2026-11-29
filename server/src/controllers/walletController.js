// MapMyDay · server/src/controllers/walletController.js
// Expenses, budgets, month summary, today's spend.
// Steps 5.2, 5.6 · Week 5 · docs/FILE-STRUCTURE.md

const Budget = require('../models/Budget');
const Category = require('../models/Category');
const Expense = require('../models/Expense');
const wallet = require('../services/walletService');
const AppError = require('../utils/AppError');
const { monthRange, userToday } = require('../utils/dates');

// The rules in walletRoutes.js have already checked and cleaned req.query, req.params and req.body.
// Every query below includes user: req.user.id, so nobody can read or change another user's money.

const EXPENSE_NOT_FOUND = 'Expense not found';
const BUDGET_NOT_FOUND = 'Budget not found';
const NOT_A_SPEND_CATEGORY = 'Choose one of your spending categories';

const today = (req) => userToday(req.user.timezone);
// No ?period means this month, in the user's timezone: '2026-11-26' -> '2026-11'.
const periodOf = (req, given) => given ?? today(req).slice(0, 7);
const send = (res, data, status = 200) => res.status(status).json({ success: true, data });

const pick = (body, fields) =>
  Object.fromEntries(fields.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]));

// A category id from the body must be the user's OWN category of kind 'spend'. A schema cannot
// check this (it would have to read another document), so the controller does, before writing.
// 400, not 404: the expense is fine, the category field in it is wrong.
const checkSpendCategory = async (req, categoryId) => {
  if (!categoryId) return; // null: "Uncategorised"
  if (!(await Category.exists({ _id: categoryId, user: req.user.id, kind: 'spend' }))) {
    throw new AppError(400, NOT_A_SPEND_CATEGORY, [{ field: 'category', message: NOT_A_SPEND_CATEGORY }]);
  }
};

// ---------- Reading ----------

// GET /api/wallet/summary?period=2026-11  -> totals and one row per category (see walletService)
const getSummary = async (req, res) => send(res, await wallet.monthSummary(req.user.id, periodOf(req, req.query.period)));

// GET /api/wallet/today  -> { date, spent_cents, count }
const getToday = async (req, res) => send(res, await wallet.daySpend(req.user.id, today(req)));

// GET /api/wallet/expenses?period=2026-11  -> the whole month, newest day first.
// No pages: the Wallet page needs the whole month at once (its calendar and day filter in
// Step 5.4 work on this list without asking the server again). The list stays small because a
// month can hold at most MAX_EXPENSES_PER_MONTH (checked when an expense is added or moved).
const listExpenses = async (req, res) => {
  const period = periodOf(req, req.query.period);
  const { start, end } = monthRange(period);
  const expenses = await Expense.find({ user: req.user.id, date: { $gte: start, $lte: end } }).sort({ date: -1, createdAt: -1 });
  send(res, { period, expenses });
};

// GET /api/wallet/budgets?period=2026-11
const listBudgets = async (req, res) => {
  const period = periodOf(req, req.query.period);
  const budgets = await Budget.find({ user: req.user.id, period }).sort({ createdAt: 1 });
  send(res, { period, budgets });
};

// ---------- Expenses ----------

// Allow-list: only these can come from the body. user or anything else is ignored.
const EXPENSE_FIELDS = ['amount_cents', 'category', 'date', 'note'];

// The expense list has no pages (see listExpenses), so a month may hold at most this many.
// That is over 30 a day: plenty for a person, and it keeps the list small (Step 5.6, guide
// Part 7: "Lists have a maximum page size").
const MAX_EXPENSES_PER_MONTH = 1000;

const checkMonthHasRoom = async (req, date) => {
  const { start, end } = monthRange(date.slice(0, 7));
  if ((await Expense.countDocuments({ user: req.user.id, date: { $gte: start, $lte: end } })) >= MAX_EXPENSES_PER_MONTH) {
    throw new AppError(400, `A month can hold at most ${MAX_EXPENSES_PER_MONTH} expenses`);
  }
};

// POST /api/wallet/expenses  { amount_cents, category?, date?, note? }. No date means today.
const createExpense = async (req, res) => {
  const fields = { date: today(req), ...pick(req.body, EXPENSE_FIELDS) };
  await checkSpendCategory(req, fields.category);
  await checkMonthHasRoom(req, fields.date);
  // The owner comes from the token, never from the body.
  const expense = await Expense.create({ ...fields, user: req.user.id });
  send(res, { expense }, 201);
};

// PUT /api/wallet/expenses/:id  -> change any of the fields; send only what changes.
const updateExpense = async (req, res) => {
  const updates = pick(req.body, EXPENSE_FIELDS);
  if (Object.keys(updates).length === 0) throw new AppError(400, 'Nothing to update');
  await checkSpendCategory(req, updates.category);
  // Moving an expense into ANOTHER month needs room there. Within its own month it changes nothing.
  if (updates.date) {
    const current = await Expense.findOne({ _id: req.params.id, user: req.user.id }).select('date');
    if (current && current.date.slice(0, 7) !== updates.date.slice(0, 7)) await checkMonthHasRoom(req, updates.date);
  }

  // runValidators: the schema rules (whole cents, real date) also apply to updates.
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: updates },
    { returnDocument: 'after', runValidators: true },
  );
  if (!expense) throw new AppError(404, EXPENSE_NOT_FOUND);
  send(res, { expense });
};

const deleteExpense = async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!expense) throw new AppError(404, EXPENSE_NOT_FOUND);
  res.json({ success: true, message: 'Expense deleted' });
};

// ---------- Budgets ----------

const duplicateBudget = (period) => {
  const message = `This category already has a budget for ${period}`;
  return new AppError(400, message, [{ field: 'category', message }]);
};

// POST /api/wallet/budgets  { category, amount_cents, period? }. No period means this month.
const createBudget = async (req, res) => {
  const { category, amount_cents } = req.body;
  const period = periodOf(req, req.body.period);
  await checkSpendCategory(req, category);

  // The polite check: a clear answer in the normal case.
  if (await Budget.exists({ user: req.user.id, period, category })) throw duplicateBudget(period);
  try {
    const budget = await Budget.create({ user: req.user.id, category, period, amount_cents });
    send(res, { budget }, 201);
  } catch (err) {
    // The guarantee: two requests at the same moment both passed the check above, and the
    // unique index { user, period, category } stopped the second one (MongoDB code 11000).
    if (err.code === 11000) throw duplicateBudget(period);
    throw err;
  }
};

// PUT /api/wallet/budgets/:id  { amount_cents }. Only the amount can change: category and
// period are what a budget IS. To move one, delete it and add a new one.
const updateBudget = async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: { amount_cents: req.body.amount_cents } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!budget) throw new AppError(404, BUDGET_NOT_FOUND);
  send(res, { budget });
};

const deleteBudget = async (req, res) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!budget) throw new AppError(404, BUDGET_NOT_FOUND);
  res.json({ success: true, message: 'Budget deleted' });
};

module.exports = {
  getSummary,
  getToday,
  listExpenses,
  listBudgets,
  createExpense,
  updateExpense,
  deleteExpense,
  createBudget,
  updateBudget,
  deleteBudget,
};
