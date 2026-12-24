# UI-13: Wallet

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Wallet.jsx`, `client/src/components/wallet/`, `client/src/App.css` |

## Problem

- Spent 4,670, Budget 2,200 and Left 50 stand side by side. "Left" counts only categories with a budget, so the numbers do not seem to add up.
- The form is always open and pushes the calendar and the list down.
- The ring chart is small in a big empty box.

## Design

- **One sentence and one bar** instead of four boxes: "2,150 of 2,200 used in categories with a budget. 2,520 in categories without one."
- **Quick add:** one line with amount, category and **Add**. Day and note are behind "More".
- **Where it went:** bars sorted by amount instead of the ring, with the name and the amount on each. Money already spent is easier to compare as bars.
- Budgets: bar and words change at 80% ("Near the limit") and at 100% ("Over by ..."). The words are always there, so colour is not needed.
- Undo after deleting an expense, if it can be done safely. If not, keep the confirm dialog.

## Done when

- [ ] The numbers at the top add up.
- [ ] An expense can be added with 3 actions: amount, category, Add.
- [ ] All amounts have the currency of the user.
- [ ] The chart has a table, as now.
- [ ] Client tests for money still pass.

## How to test

1. Add an expense with a comma and one with a point. Go over a budget. Change the month.
