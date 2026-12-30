// MapMyDay · client/src/context/WalletContext.jsx
// One month of expenses, budgets and the summary.
// Steps 5.3, UI-13, UI-15 · Week 5 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as categoriesApi from '../api/categories';
import * as walletApi from '../api/wallet';
import { inMonth } from '../utils/walletSummary';

const WalletContext = createContext(null);

const byName = (a, b) => a.name.localeCompare(b.name);
// The month can be loaded again while a new record is still being saved. Then the list has it already,
// and it must not be counted twice.
const without = (list, record) => list.filter((x) => x.id !== record.id);

// "Undo" stays on screen for some seconds, also on another page. If the user has left the Wallet and
// come back by then, the Undo belongs to the old provider, so it tells the new one to load again.
const CHANGED = 'mapmyday:wallet-changed';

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
  const isLoading = useRef(false);
  const isMounted = useRef(false);

  const showMonth = useCallback((next) => {
    monthRef.current = next;
    setMonth(next);
    setError(''); // it was about the other month
  }, []);

  const load = useCallback(async (period) => {
    // Clicking "next month" three times fast starts three loads. Only the newest may set state.
    const request = ++latestLoad.current;
    isLoading.current = true;
    setLoading(true);
    // An error stays until a load works. Its card has the button "Try again", which must not come and go.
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
      setError('');
    } catch (err) {
      if (request === latestLoad.current) setError(err.message);
    } finally {
      if (request === latestLoad.current) {
        isLoading.current = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    load(month);
  }, [load, month]);

  const reload = useCallback(() => load(monthRef.current), [load]);

  useEffect(() => {
    isMounted.current = true;
    window.addEventListener(CHANGED, reload);
    return () => {
      isMounted.current = false;
      window.removeEventListener(CHANGED, reload);
    };
  }, [reload]);

  // After something was added: is the list on screen able to show it?
  const catchUp = useCallback(() => {
    if (!isMounted.current) window.dispatchEvent(new Event(CHANGED));
    // The month is being loaded right now. That answer may have been made before the new record.
    else if (isLoading.current) reload();
  }, [reload]);

  // Is this day in the month on screen? An expense saved for another month leaves the list.
  const inShownMonth = useCallback((date) => inMonth(monthRef.current, date), []);

  // Each change waits for the server, then copies the server's answer into the lists.
  // On an error the lists stay as they were, and the caller gets the error to show.

  const addExpense = useCallback(async (fields) => {
    const { expense } = await walletApi.createExpense(fields);
    if (inShownMonth(expense.date)) setExpenses((list) => [expense, ...without(list, expense)]);
    catchUp();
    return expense;
  }, [inShownMonth, catchUp]);

  const editExpense = useCallback(async (id, fields) => {
    const { expense } = await walletApi.updateExpense(id, fields);
    setExpenses((list) => (inShownMonth(expense.date) ? list.map((e) => (e.id === id ? expense : e)) : list.filter((e) => e.id !== id)));
    return expense;
  }, [inShownMonth]);

  const removeExpense = useCallback(async (id) => {
    await walletApi.deleteExpense(id);
    setExpenses((list) => list.filter((e) => e.id !== id));
  }, []);

  // Undo of a delete: the same expense is made again, with everything the user can see of it.
  const restoreExpense = useCallback(
    ({ amount_cents, category, date, note }) => addExpense({ amount_cents, category, date, note }),
    [addExpense],
  );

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

  // Undo of the line above, in the month the budget was for.
  const restoreBudget = useCallback(
    async ({ category, period, amount_cents }) => {
      const { budget } = await walletApi.createBudget({ category, period, amount_cents });
      if (monthRef.current === period) setBudgets((list) => [...without(list, budget), budget]);
      catchUp();
      return budget;
    },
    [catchUp],
  );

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
      restoreExpense,
      saveBudget,
      removeBudget,
      restoreBudget,
      addCategory,
      removeCategory,
    }),
    [month, showMonth, expenses, budgets, categories, loading, error, reload, addExpense, editExpense, removeExpense, restoreExpense, saveBudget, removeBudget, restoreBudget, addCategory, removeCategory],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export const useWallet = () => {
  const value = useContext(WalletContext);
  if (!value) throw new Error('useWallet must be used inside <WalletProvider>');
  return value;
};
