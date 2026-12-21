// MapMyDay · server/src/routes/walletRoutes.js
// /api/wallet routes.
// Step 5.2 · Week 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body, param, query } = require('express-validator');
const {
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
} = require('../controllers/walletController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { MAX_AMOUNT_CENTS } = require('../models/Expense');
const { YEARS_TEXT: YEARS, isRealDate, isRealMonth } = require('../utils/dates');

// ---------- Money ----------

// amount_cents must be a real JSON NUMBER that is whole: 1999, not 19.99 and not the text "1999".
// Text is refused on purpose: the browser turns what the user typed into cents with parseMoney
// (client/src/utils/money.js), so the server only ever receives numbers it does not have to guess.
// typeof first: express-validator would check each item of a list, and an object must never pass.
const amountRule = (optional = false) =>
  (optional ? body('amount_cents').optional() : body('amount_cents'))
    .custom((v) => typeof v === 'number').withMessage('Amount must be a number of cents, like 1999 for 19.99').bail()
    .custom(Number.isInteger).withMessage('Amount must be a whole number of cents, like 1999 for 19.99').bail()
    .custom((v) => v >= 1 && v <= MAX_AMOUNT_CENTS).withMessage(`Amount must be from 1 to ${MAX_AMOUNT_CENTS} cents`);

// ---------- Other fields ----------

// isString() first: on a list like ["<id>"], isMongoId() alone checks each item and lets it through.
const categoryRule = ({ required }) =>
  (required ? body('category') : body('category').optional({ values: 'null' })) // null = "Uncategorised"
    .isString().withMessage('Invalid category').bail()
    .isMongoId().withMessage('Invalid category');

const dateRule = () =>
  body('date').optional().custom(isRealDate).withMessage(`Date must be a real day like 2026-11-26, ${YEARS}`);

const noteRule = () =>
  body('note')
    .optional()
    .isString().withMessage('Note must be text').bail()
    .trim()
    .isLength({ max: 200 }).withMessage('Note must be at most 200 characters');

const periodMessage = `Period must be a month like 2026-11, ${YEARS}`;
// ?period=2026-11&period=2026-12 turns the value into a LIST (see once() in analyticsRoutes.js).
// isString() refuses a list. Missing means this month: the controller fills it in.
const periodRule = (chain) => chain.optional().isString().withMessage(periodMessage).bail().custom(isRealMonth).withMessage(periodMessage);

// A MongoDB id is 24 letters and digits. Anything else cannot be a real id.
const idRule = () => param('id').isMongoId().withMessage('Invalid id');

// ---------- Rule lists ----------

const periodQueryRules = [periodRule(query('period')), validate];
const createExpenseRules = [amountRule(), categoryRule({ required: false }), dateRule(), noteRule(), validate];
const updateExpenseRules = [idRule(), amountRule(true), categoryRule({ required: false }), dateRule(), noteRule(), validate];
const createBudgetRules = [categoryRule({ required: true }), amountRule(), periodRule(body('period')), validate];
// Only the amount can change. A category or period in the body is ignored by the controller.
const updateBudgetRules = [idRule(), amountRule(), validate];
const idRules = [idRule(), validate];

const router = express.Router();

// Every wallet route needs a logged-in user. It also gives the controller req.user.timezone.
router.use(requireAuth);

router.get('/summary', periodQueryRules, getSummary);
router.get('/today', getToday);

router.get('/expenses', periodQueryRules, listExpenses);
router.post('/expenses', createExpenseRules, createExpense);
router.put('/expenses/:id', updateExpenseRules, updateExpense);
router.delete('/expenses/:id', idRules, deleteExpense);

router.get('/budgets', periodQueryRules, listBudgets);
router.post('/budgets', createBudgetRules, createBudget);
router.put('/budgets/:id', updateBudgetRules, updateBudget);
router.delete('/budgets/:id', idRules, deleteBudget);

module.exports = router;
