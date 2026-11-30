// MapMyDay · client/src/components/wallet/SpendingCalendar.jsx
// Month grid with each day's spend. Clicking a day filters the page.
// Step 5.4 · Week 5 · docs/FILE-STRUCTURE.md

import { useRef, useState } from 'react';
import { addDays, formatDay, monthGrid, monthRange } from '../../utils/dates';
import { formatMoney, formatMoneyShort } from '../../utils/money';
import { inMonth, spendLevel } from '../../utils/walletSummary';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The arrow keys move like on a calendar: a day left or right, a week up or down.
const MOVES = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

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
  const buttons = useRef(new Map()); // day -> its <button>, to move the focus with the arrow keys

  // ROVING TABINDEX: the whole calendar is ONE stop for the Tab key (not 30), and the arrow keys
  // move inside it. Only the "active" day has tabIndex 0; every other day has -1.
  // The active day is the last one the arrows reached, else the chosen day, else today, else the 1st.
  const [arrowDay, setArrowDay] = useState(null);
  const fallback = selectedDay ?? (inMonth(month, today) ? today : start);
  const activeDay = arrowDay && inMonth(month, arrowDay) ? arrowDay : fallback;

  const moveTo = (day) => {
    const target = day < start ? start : day > end ? end : day; // stay inside the month
    setArrowDay(target);
    buttons.current.get(target)?.focus();
  };

  const onKeyDown = (e, day) => {
    if (MOVES[e.key]) moveTo(addDays(day, MOVES[e.key]));
    else if (e.key === 'Home') moveTo(start);
    else if (e.key === 'End') moveTo(end);
    else return; // Enter and Space already press the button
    e.preventDefault(); // the arrows must not scroll the page as well
  };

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
          // The full words for a screen reader: "Tuesday, 3 November: LKR 1,250.00 in 2 expenses".
          const label = `${formatDay(day)}${day === today ? ' (today)' : ''}: ${
            total ? `${formatMoney(spent, currency)} in ${total.count} ${total.count === 1 ? 'expense' : 'expenses'}` : 'nothing spent'
          }`;
          return (
            <button
              key={day}
              ref={(el) => (el ? buttons.current.set(day, el) : buttons.current.delete(day))}
              type="button"
              className={classes}
              tabIndex={day === activeDay ? 0 : -1}
              aria-pressed={chosen}
              aria-label={label}
              title={label}
              onClick={() => {
                setArrowDay(day);
                onSelect(chosen ? null : day);
              }}
              onKeyDown={(e) => onKeyDown(e, day)}
            >
              <span className="spend-cal-date">{Number(day.slice(8))}</span>
              {/* Rounded to fit ('1.23K'); the exact amount is in the label above. */}
              {total && <span className="spend-cal-amount">{formatMoneyShort(spent, currency)}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
