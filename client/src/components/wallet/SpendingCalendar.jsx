// MapMyDay · client/src/components/wallet/SpendingCalendar.jsx
// Month grid with each day's spend. Clicking a day filters the page.
// Steps 5.4, 5.8 · Week 5 · docs/FILE-STRUCTURE.md

import useCalendarKeys from '../../hooks/useCalendarKeys';
import { dayParts, formatDay, monthGrid, monthRange } from '../../utils/dates';
import { formatMoney, formatMoneyShort } from '../../utils/money';
import { inMonth, spendLevel } from '../../utils/walletSummary';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// props:
//   month        'YYYY-MM', the month shown
//   today        'YYYY-MM-DD' in the user's timezone
//   totals       { day: { spent_cents, count } } from totalsByDay()
//   selectedDay  the chosen day, or null for the whole month
//   onSelect     (day or null). Choosing the chosen day again goes back to the whole month.
//   currency     the user's currency
//
// THE IDEA (guide Step 5.4): every number here comes from the expenses the page already has.
// A click only changes selectedDay in the page; nothing is asked from the server.
export default function SpendingCalendar({ month, today, totals, selectedDay, onSelect, currency }) {
  const { start, end } = monthRange(month);
  const days = monthGrid(month);
  const maxSpent = Math.max(0, ...Object.values(totals).map((t) => t.spent_cents));
  // One Tab stop, arrow keys between days (hooks/useCalendarKeys.js). Until a key or a click
  // reaches a day, the Tab stop is the chosen day, else today, else the 1st.
  const { dayProps, remember } = useCalendarKeys({
    start,
    end,
    fallbackDay: selectedDay ?? (inMonth(month, today) ? today : start),
  });

  const monthWords = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${start}T00:00:00Z`));

  return (
    <section className="card spend-cal-card" aria-labelledby="spend-cal-title">
      <h2 id="spend-cal-title" className="chart-title">
        Spending calendar
      </h2>
      <p id="spend-cal-help" className="settings-hint">
        Choose a day to see only that day. Choose it again to see the whole month. Arrow keys move between days.
      </p>

      <div className="spend-cal" role="group" aria-label={`Days of ${monthWords}`} aria-describedby="spend-cal-help">
        {/* Each day's own label says its weekday, so these headings are only for the eye. */}
        {WEEKDAYS.map((w) => (
          <span key={w} className="spend-cal-weekday" aria-hidden="true">
            {w}
          </span>
        ))}
        {days.map((day) => {
          // Days of the next or last month only fill the grid: empty boxes, not buttons.
          if (!inMonth(month, day)) return <span key={day} className="spend-cal-blank" aria-hidden="true" />;

          const total = totals[day];
          const spent = total?.spent_cents ?? 0;
          const chosen = day === selectedDay;
          const classes = ['spend-cal-day', `spend-level-${spendLevel(spent, maxSpent)}`, day === today ? 'today' : '', chosen ? 'selected' : '']
            .filter(Boolean)
            .join(' ');
          // What a screen reader says: "Tuesday, 3 November (today): LKR 1,250.00 in 2 expenses".
          // Step 5.8: built from the button's own text, not an aria-label, so the name CONTAINS
          // the number that is seen (WCAG 2.5.3). The words around it are visually hidden.
          const { before, number, after } = dayParts(day);
          const todayWord = day === today ? ' (today)' : '';
          const expenseWord = total?.count === 1 ? 'expense' : 'expenses';
          const spentWords = total ? `${formatMoney(spent, currency)} in ${total.count} ${expenseWord}` : 'nothing spent';
          return (
            <button
              key={day}
              {...dayProps(day)}
              type="button"
              className={classes}
              aria-pressed={chosen}
              title={`${formatDay(day)}${todayWord}: ${spentWords}`}
              onClick={() => {
                remember(day);
                onSelect(chosen ? null : day);
              }}
            >
              <span className="spend-cal-date">
                <span className="visually-hidden">{before}</span>
                {Number(number)}
                <span className="visually-hidden">{`${after}${todayWord}: ${spentWords}`}</span>
              </span>
              {/* Rounded to fit ('1.23K') and only for the eye: the exact amount is read out above. */}
              {total && <span className="spend-cal-amount" aria-hidden="true">{formatMoneyShort(spent, currency)}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
