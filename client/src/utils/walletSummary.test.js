// MapMyDay · client/src/utils/walletSummary.test.js
// Tests for the Wallet page's numbers.
// Step 5.3 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, expect, it } from 'vitest';
import { budgetState, groupByDay, inMonth, monthBar, percentOf, shiftMonth, spendLevel, summarizeMonth, totalsByDay } from './walletSummary';

const categories = [
  { id: 'food', name: 'Food' },
  { id: 'transport', name: 'Transport' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'gifts', name: 'Gifts' },
];
let n = 0;
const spend = (amount_cents, category, date = '2026-10-10') => ({ id: `e${++n}`, amount_cents, category, date, createdAt: `2026-10-10T00:00:${String(n).padStart(2, '0')}Z` });

// The same month as the server check (server: wallet-check.mjs), so both sides agree.
const october = {
  categories,
  expenses: [spend(4000, 'food'), spend(5000, 'food'), spend(3000, 'transport'), spend(700, null)],
  budgets: [
    { id: 'b1', category: 'food', amount_cents: 10000 },
    { id: 'b2', category: 'transport', amount_cents: 2000 },
    { id: 'b3', category: 'shopping', amount_cents: 5000 },
  ],
};

describe('budgetState', () => {
  it('none, under, near from 80%, over above 100%', () => {
    expect(budgetState(500, null)).toBe('none');
    expect(budgetState(799, 1000)).toBe('under');
    expect(budgetState(800, 1000)).toBe('near');
    expect(budgetState(1000, 1000)).toBe('near'); // exactly the budget is not over
    expect(budgetState(1001, 1000)).toBe('over');
  });

  it('is exact where dividing would not be', () => {
    expect(budgetState(8, 10)).toBe('near');
    expect(budgetState(23999999, 30000000)).toBe('under');
    expect(budgetState(24000000, 30000000)).toBe('near');
  });
});

describe('percentOf', () => {
  it('rounds to a whole percent and is 0 for no total', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(2, 3)).toBe(67);
    expect(percentOf(3000, 2000)).toBe(150);
    expect(percentOf(5, 0)).toBe(0);
  });
});

describe('summarizeMonth', () => {
  const { rows, totals } = summarizeMonth(october);
  const row = (name) => rows.find((r) => r.name === name);

  it('totals: the same numbers as the server', () => {
    expect(totals).toEqual({ spent_cents: 12700, in_budget_cents: 12000, outside_cents: 700, budget_cents: 17000, remaining_cents: 5000, over_count: 1, expense_count: 4 });
  });

  it('the two parts of the spending always add up to the total (UI-13)', () => {
    const months = [october, { ...october, budgets: [] }, { ...october, expenses: [] }, { categories: [], budgets: [], expenses: [spend(250, 'gone')] }];
    for (const month of months) {
      const t = summarizeMonth(month).totals;
      expect(t.in_budget_cents + t.outside_cents).toBe(t.spent_cents);
    }
  });

  it('one row per category, even with nothing spent, biggest spending first', () => {
    expect(rows.map((r) => r.name)).toEqual(['Food', 'Transport', 'Uncategorised', 'Gifts', 'Shopping']);
  });

  it('each row has its state, percent and what is left', () => {
    expect(row('Food')).toMatchObject({ spent_cents: 9000, count: 2, budget_id: 'b1', percent: 90, state: 'near', remaining_cents: 1000 });
    expect(row('Transport')).toMatchObject({ percent: 150, state: 'over', remaining_cents: -1000 });
    expect(row('Shopping')).toMatchObject({ spent_cents: 0, percent: 0, state: 'under' });
    expect(row('Gifts')).toMatchObject({ budget_cents: null, percent: null, state: 'none' });
    expect(row('Uncategorised')).toMatchObject({ category: null, key: 'none', spent_cents: 700, state: 'none' });
  });

  it('adding one expense changes the total and the row at once', () => {
    const after = summarizeMonth({ ...october, expenses: [...october.expenses, spend(1500, 'food')] });
    expect(after.totals.spent_cents).toBe(14200);
    expect(after.rows.find((r) => r.name === 'Food')).toMatchObject({ spent_cents: 10500, state: 'over' });
    expect(after.totals.over_count).toBe(2);
  });

  it('no Uncategorised row when everything has a category', () => {
    const { rows: only } = summarizeMonth({ categories, budgets: [], expenses: [spend(100, 'food')] });
    expect(only.some((r) => r.key === 'none')).toBe(false);
  });

  it('a deleted category keeps its money in the totals', () => {
    const { rows: list, totals: t } = summarizeMonth({ categories: [], budgets: [], expenses: [spend(250, 'gone')] });
    expect(list[0]).toMatchObject({ name: 'Deleted category', spent_cents: 250 });
    expect(t.spent_cents).toBe(250);
  });

  it('an empty month is all zeros', () => {
    expect(summarizeMonth({ categories: [], budgets: [], expenses: [] }).totals).toEqual({
      spent_cents: 0, in_budget_cents: 0, outside_cents: 0, budget_cents: 0, remaining_cents: 0, over_count: 0, expense_count: 0,
    });
  });
});

describe('monthBar', () => {
  const bar = (in_budget_cents, budget_cents, outside_cents) => monthBar({ in_budget_cents, budget_cents, outside_cents });

  it('used, left and outside fill the bar', () => {
    expect(bar(100, 200, 200)).toEqual({ used: 25, over: 0, left: 25, outside: 50 });
  });

  it('more than all budgets: the rest is over, and nothing is left', () => {
    expect(bar(300, 200, 100)).toEqual({ used: 50, over: 25, left: 0, outside: 25 });
  });

  it('nothing spent and no budgets: an empty bar, not a division by 0', () => {
    expect(bar(0, 0, 0)).toEqual({ used: 0, over: 0, left: 0, outside: 0 });
  });
});

describe('groupByDay', () => {
  it('newest day first, newest added first inside a day', () => {
    const a = spend(1, 'food', '2026-10-03');
    const b = spend(2, 'food', '2026-10-20');
    const c = spend(3, 'food', '2026-10-03');
    const groups = groupByDay([a, b, c]);
    expect(groups.map((g) => g.date)).toEqual(['2026-10-20', '2026-10-03']);
    expect(groups[1].expenses.map((e) => e.id)).toEqual([c.id, a.id]);
  });
});

describe('shiftMonth', () => {
  it('moves by months, across years', () => {
    expect(shiftMonth('2026-11', 1)).toBe('2026-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-11', 0)).toBe('2026-11');
  });
});

describe('inMonth', () => {
  it('is true only inside the month, first and last day included', () => {
    expect(inMonth('2026-11', '2026-11-01')).toBe(true);
    expect(inMonth('2026-11', '2026-11-30')).toBe(true);
    expect(inMonth('2026-11', '2026-12-01')).toBe(false);
    expect(inMonth('2026-11', '2026-10-31')).toBe(false);
    expect(inMonth('2028-02', '2028-02-29')).toBe(true);
  });
});

describe('totalsByDay and spendLevel (the calendar)', () => {
  it("adds up each day's expenses; days with none are not in it", () => {
    const days = totalsByDay([spend(1000, 'food', '2026-11-03'), spend(250, null, '2026-11-03'), spend(99, 'food', '2026-11-20')]);
    expect(days).toEqual({ '2026-11-03': { spent_cents: 1250, count: 2 }, '2026-11-20': { spent_cents: 99, count: 1 } });
    expect(totalsByDay([])).toEqual({});
  });

  it('level 0 for nothing, 4 for the biggest day, at least 1 for any spending', () => {
    expect(spendLevel(0, 1000)).toBe(0);
    expect(spendLevel(1000, 1000)).toBe(4);
    expect(spendLevel(1, 1000)).toBe(1);
    expect(spendLevel(500, 1000)).toBe(2);
    expect(spendLevel(751, 1000)).toBe(4);
    expect(spendLevel(5, 0)).toBe(0);
  });
});
