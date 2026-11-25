// MapMyDay · server/src/models/Expense.js
// One expense. amount_cents is a whole number.
// Step 5.2 · Week 5 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const { isRealDate } = require('../utils/dates');

// MONEY IS A WHOLE NUMBER of the currency's smallest unit: LKR 19.99 is 1999 (see client/src/utils/money.js).
// The largest amount for one expense or one budget: 100,000,000,000 units (LKR 1 billion).
// Far above any real expense, and far below the 9,007,199,254,740,991 where JavaScript numbers stop being exact,
// so even a month of the biggest amounts still adds up exactly.
const MAX_AMOUNT_CENTS = 100_000_000_000;

// The same rule for expenses and budgets: Mongoose turns '12.34' into 12.34, and this refuses it.
const amountCents = {
  type: Number,
  required: true,
  min: [1, 'Amount must be at least 1 cent'],
  max: [MAX_AMOUNT_CENTS, 'Amount is too large'],
  validate: { validator: Number.isInteger, message: 'Amount must be a whole number of cents' },
};

const expenseSchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount_cents: amountCents,
    // A 'spend' category of the same user, or null for "Uncategorised". The controller checks
    // owner and kind, because a schema cannot look at another document.
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    // The user's own calendar day, as text, like every date in MapMyDay.
    date: {
      type: String,
      required: true,
      validate: { validator: isRealDate, message: 'Date must be a real day like 2026-11-26' },
    },
    note: { type: String, trim: true, maxlength: 200, default: '' },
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

// "This user's expenses for this month, newest first": the Wallet page and the summary.
expenseSchema.index({ user: 1, date: -1 });
// "Does this category still have expenses?": asked before a spend category is deleted.
expenseSchema.index({ user: 1, category: 1 });

const Expense = mongoose.model('Expense', expenseSchema);

module.exports = Expense;
module.exports.MAX_AMOUNT_CENTS = MAX_AMOUNT_CENTS;
module.exports.amountCents = amountCents;
