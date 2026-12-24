# UI-14: Insights and Focus metrics

| | |
|---|---|
| **Status** | Open |
| **Do first** | UI-08 (same words), UI-11 |
| **Files** | `client/src/pages/Analytics.jsx`, `client/src/pages/FocusMetrics.jsx`, `client/src/components/common/ChartCard.jsx`, `client/src/components/common/AppShell.jsx` |

## Problem

- "Completion per day" draws a free day as 0%. It looks like failure.
- Focus metrics can be reached only from a link here.
- The charts have no message. The user must find out alone what they mean.
- "Spent" means time here and money in Wallet.

## Design

- **Two tabs on one page:** Plans and Focus. Both addresses stay.
- **Free days are gaps** in the line, not zeros.
- **Each chart has a title that says the result,** for example "You finish most between 9 and 11". Without enough data: the plain title.
- "Spent" becomes "Time spent".
- One chart shows one thing. A chart with one series needs no legend, because the title says it.
- Only the colours `--chart-1` to `--chart-6`, in their order. Focus time is always water blue.

## Done when

- [ ] A free day is never shown as 0%.
- [ ] Both tabs can be opened by their address and with the keyboard.
- [ ] A title never says more than the numbers show.
- [ ] Every chart still has its table.
- [ ] The charts are readable at 360 px.

## How to test

1. Open the page with a new account, with one day of data, and with 30 days.
