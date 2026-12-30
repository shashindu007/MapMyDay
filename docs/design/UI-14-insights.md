# UI-14: Insights and Focus metrics

| | |
|---|---|
| **Status** | Built, waiting for merge |
| **Do first** | UI-08 (same words), UI-11 |
| **Files** | new `client/src/pages/Insights.jsx`, `client/src/pages/Analytics.jsx` and `FocusMetrics.jsx`, new `client/src/components/insights/Report.jsx`, `client/src/components/common/ChartCard.jsx` and `RouteFocus.jsx`, new `client/src/components/common/BarList.jsx`, `client/src/hooks/useChartColors.js`, new `client/src/utils/insights.js` with tests, `client/src/App.jsx` and `App.css`, `server/src/services/statsService.js` with tests |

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

## What changed while building

- **The title says the result, and a small line under it says what is drawn.** The rules for the titles are in `utils/insights.js`. They need enough data and a clear answer. If not, the plain title stays. A title never blames: a bad month has the plain title too.
- **Today is not in the line until everything is done,** because the day is not over. A note says "1 of 5 done so far".
- **The list "What your sessions say" is gone.** Its sentences said the same as the tiles and the titles. The server sends only numbers now.
- **The categories are bars with words** (`BarList.jsx`, the same as in the Wallet) instead of a ring and tall columns. Long names fit on a phone.
- **Both tabs use the same choice of days,** 7, 14, 30 or 90, and it stays when the tab changes.
- **"Success rate 80%" is now "4 of 5 full sessions".** Stopping early is not a failure.
- The first chart takes the whole row, so there is no empty place next to the third one.

## Problems found and fixed on the way

| Problem | Fix |
|---|---|
| After choosing 90 days, the page said "The last 90 days" over the numbers of 30 days, until the new ones came | The title belongs to the numbers. The old ones are lighter while the new ones load |
| A slow answer could come in late: "The last 7 days" over the numbers of 90 days | Only the newest request is used |
| The first week in "Focus per week" was cut where the range starts, so it looked weak | The server counts whole weeks |
| The curved line went under 0% between two days | Straight lines |
| A new account had "0% completed" and "0% success rate" | "—", with "Nothing planned yet" or "None yet" |
| "1 sessions" | Gone with the list |
| After an error, or while loading, the page title was gone | The title and the tabs are always there |

## Done when

- [x] A free day is never shown as 0%.
- [x] Both tabs can be opened by their address and with the keyboard.
- [x] A title never says more than the numbers show.
- [x] Every chart still has its table.
- [x] The charts are readable at 360 px.

## How to test

1. Open the page with a new account, with one day of data, and with 30 days.
