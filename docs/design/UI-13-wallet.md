# UI-13: Wallet

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-05 |
| **Files** | `client/src/pages/Wallet.jsx`, `client/src/components/wallet/` (new `MonthTotal.jsx`, `SpendBars.jsx`), new `client/src/components/common/ChartTable.jsx`, new `client/src/hooks/useUndo.js`, `client/src/context/WalletContext.jsx`, `client/src/utils/walletSummary.js` and `money.js` with tests, `client/src/App.css`, `server/src/services/walletService.js` with tests |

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

## What changed while building

- **The sentence has a bar with the same parts:** used, still left, over, and a striped part for money in categories without a budget. The line under it names the categories that are over. These numbers are always for the whole month, also when a day is chosen.
- **The server uses 80% too.** Its rule was 90%, and both must be the same.
- **Undo makes the expense again** with the same amount, category, day and note, so it may move to the top of its day. If the Undo fails, the message offers "Try again". Removing a budget has an Undo as well.
- **The form stays while another month loads.** If the day is not today, a line under the boxes says which day it is.
- **On a wide screen the expenses start next to the calendar,** so there is no empty place under the bars.
- **Today is the yellow number and the chosen day has a border,** the same as in the Calendar.
- The Wallet does not load Chart.js any more (about 64 kB less to download).

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| "Delete category" also removed the budgets of every other month, without asking | A dialog that says so. This one has no Undo |
| `12,50` got only "Enter an amount like 1,250.50" | "Use a point before the cents: 12.50". The app does not guess |
| A typed amount was lost when the month changed | The form stays on the page |
| After Edit, Cancel, a closed budget, "This month" and "Show the whole month" the keyboard focus was lost | It goes to the button or heading that belongs to it |
| Two presses at the same moment could add an expense twice | The second one is stopped at once, for Add and for Undo |
| When a month was loaded again while an expense was still being saved, the page counted that expense twice until the next load | The list never holds the same expense twice |
| On a phone, amounts from 1 million were cut off in the spending calendar | The amount uses the whole width of the day |

**Not changed:** a budget belongs to one month, so it must be set again each month.

## Done when

- [x] The numbers at the top add up.
- [x] An expense can be added with 3 actions: amount, category, Add.
- [x] All amounts have the currency of the user.
- [x] The chart has a table, as now.
- [x] Client tests for money still pass.

## How to test

1. Add an expense with a comma and one with a point. Go over a budget. Change the month.
