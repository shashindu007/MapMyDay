// MapMyDay · server/src/models/Budget.js
// Monthly budget per spend category. Unique index { user, period, category }.
// Step 5.2 · Week 5 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { amountCents } = require('./Expense');
const { isRealMonth } = require('../utils/dates');

// A month, like '2026-11': the month part is 01 to 12, the year from MIN_YEAR to MAX_YEAR (BUG-001).

const budgetSchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // A 'spend' category of the same user (the controller checks it). A budget always has one:
    // "Uncategorised" spending has no budget. immutable: to move a budget, delete it and add a new one.
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, immutable: true },
    period: {
      type: String,
      required: true,
      immutable: true,
      validate: { validator: isRealMonth, message: 'Period must look like 2026-11' },
    },
    amount_cents: amountCents,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// One budget per category per month. The database itself refuses a second one, even when two
// requests arrive at the same moment. It also serves "this user's budgets for this month".
budgetSchema.index({ user: 1, period: 1, category: 1 }, { unique: true });

const Budget = mongoose.model('Budget', budgetSchema);

module.exports = Budget;
