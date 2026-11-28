// MapMyDay · client/src/context/WalletContext.jsx
// One month of expenses, budgets and the summary.
// Step 5.3 · Week 5 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as categoriesApi from '../api/categories';
import * as walletApi from '../api/wallet';
import { inMonth } from '../utils/walletSummary';

const WalletContext = createContext(null);

const byName = (a, b) => a.name.localeCompare(b.name);


// Holds only what the server sent for ONE month: expenses, budgets, and the spend categories.
// Totals, bars and the chart are not kept here: the page calculates them from these lists
// (utils/walletSummary.js), so they can never disagree with the list on screen.
// initialMonth: 'YYYY-MM', the month to show first (this month, in the user's timezone).
export function WalletProvider({ initialMonth, children }) {
  const [month, setMonth] = useState(initialMonth);
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // The month on screen RIGHT NOW. An answer that arrives after the user moved to another month
  // must not be put into the new month's lists.
  // Changed together with the state, in showMonth, so it is right even before React re-renders.
  const monthRef = useRef(month);
  const latestLoad = useRef(0);

  const showMonth = useCallback((next) => {
    monthRef.current = next;
    setMonth(next);
  }, []);

  const load = useCallback(async (period) => {
    // Clicking "next month" three times fast starts three loads. Only the newest may set state.
    const request = ++latestLoad.current;
    setLoading(true);
    setError('');
    try {
      const [e, b, c] = await Promise.all([
        walletApi.listExpenses(period),
        walletApi.listBudgets(period),
        categoriesApi.listCategories('spend'),
      ]);
      if (request !== latestLoad.current) return;
      setExpenses(e.expenses);
      setBudgets(b.budgets);
      setCategories([...c.categories].sort(byName));
    } catch (err) {
      if (request === latestLoad.current) setError(err.message);
    } finally {
      if (request === latestLoad.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(month);
  }, [load, month]);

  const reload = useCallback(() => load(monthRef.current), [load]);

  // Is this day in the month on screen? An expense saved for another month leaves the list.
  const inShownMonth = useCallback((date) => inMonth(monthRef.current, date), []);

  // Each change waits for the server, then copies the server's answer into the lists.
  // On an error the lists stay as they were, and the caller gets the error to show.

  const addExpense = useCallback(async (fields) => {
    const { expense } = await walletApi.createExpense(fields);
    if (inShownMonth(expense.date)) setExpenses((list) => [expense, ...list]);
    return expense;
  }, [inShownMonth]);

  const editExpense = useCallback(async (id, fields) => {
    const { expense } = await walletApi.updateExpense(id, fields);
    setExpenses((list) => (inShownMonth(expense.date) ? list.map((e) => (e.id === id ? expense : e)) : list.filter((e) => e.id !== id)));
    return expense;
  }, [inShownMonth]);

  const removeExpense = useCallback(async (id) => {
    await walletApi.deleteExpense(id);
    setExpenses((list) => list.filter((e) => e.id !== id));
  }, []);

  // Set a category's budget for the month on screen: a new one, or a new amount for the one it has.
  const saveBudget = useCallback(
    async (categoryId, amountCents) => {
      const period = monthRef.current;
      const existing = budgets.find((b) => b.category === categoryId);
      const { budget } = existing
        ? await walletApi.updateBudget(existing.id, amountCents)
        : await walletApi.createBudget({ category: categoryId, period, amount_cents: amountCents });
      if (monthRef.current === period) setBudgets((list) => [...list.filter((b) => b.id !== budget.id), budget]);
      return budget;
    },
    [budgets],
  );

  const removeBudget = useCallback(async (id) => {
    await walletApi.deleteBudget(id);
    setBudgets((list) => list.filter((b) => b.id !== id));
  }, []);

  const addCategory = useCallback(async (name) => {
    const { category } = await categoriesApi.createCategory({ name, kind: 'spend' });
    setCategories((list) => [...list, category].sort(byName));
    return category;
  }, []);

  // The server refuses (409) while the category has expenses, in ANY month; the caller shows why.
  // When it is deleted, the server deletes its budgets too, so they leave this list as well.
  const removeCategory = useCallback(async (id) => {
    await categoriesApi.deleteCategory(id);
    setCategories((list) => list.filter((c) => c.id !== id));
    setBudgets((list) => list.filter((b) => b.category !== id));
  }, []);

  const value = useMemo(
    () => ({
      month,
      setMonth: showMonth,
      expenses,
      budgets,
      categories,
      loading,
      error,
      reload,
      addExpense,
      editExpense,
      removeExpense,
      saveBudget,
      removeBudget,
      addCategory,
      removeCategory,
    }),
    [month, showMonth, expenses, budgets, categories, loading, error, reload, addExpense, editExpense, removeExpense, saveBudget, removeBudget, addCategory, removeCategory],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export const useWallet = () => {
  const value = useContext(WalletContext);
  if (!value) throw new Error('useWallet must be used inside <WalletProvider>');
  return value;
};
