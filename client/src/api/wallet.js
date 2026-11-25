// MapMyDay · client/src/api/wallet.js
// Expense, budget and summary requests.
// Step 5.3 · Week 5 · docs/FILE-STRUCTURE.md

import api from './client';

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).
// Every amount is amount_cents: a whole number made by parseMoney (utils/money.js). period is 'YYYY-MM'.

const data = (body) => body.data;

// -> { period, expenses }, newest day first
export const listExpenses = (period) => api.get('/wallet/expenses', { params: { period } }).then(data);
// fields: { amount_cents, category (id or null), date, note } -> { expense }
export const createExpense = (fields) => api.post('/wallet/expenses', fields).then(data);
// fields: any of the four -> { expense }
export const updateExpense = (id, fields) => api.put(`/wallet/expenses/${id}`, fields).then(data);
export const deleteExpense = (id) => api.delete(`/wallet/expenses/${id}`);

// -> { period, budgets }
export const listBudgets = (period) => api.get('/wallet/budgets', { params: { period } }).then(data);
// -> { budget }. A second budget for the same category and month is refused (400, field category).
export const createBudget = ({ category, period, amount_cents }) => api.post('/wallet/budgets', { category, period, amount_cents }).then(data);
// Only the amount can change. -> { budget }
export const updateBudget = (id, amount_cents) => api.put(`/wallet/budgets/${id}`, { amount_cents }).then(data);
export const deleteBudget = (id) => api.delete(`/wallet/budgets/${id}`);

// The server's own totals. The Wallet page adds up its list itself (utils/walletSummary.js);
// these are for pages that do not load the whole month, such as Today (Step 5.5).
export const getWalletSummary = (period) => api.get('/wallet/summary', { params: { period } }).then(data);
// -> { date, spent_cents, count }
export const getTodaySpend = () => api.get('/wallet/today').then(data);
