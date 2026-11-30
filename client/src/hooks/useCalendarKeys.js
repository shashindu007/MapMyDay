// MapMyDay · client/src/hooks/useCalendarKeys.js
// Keyboard moves for a month calendar of day buttons: one Tab stop, arrow keys between days.
// Steps 5.4, 5.8 · Week 5 · docs/FILE-STRUCTURE.md

import { useRef, useState } from 'react';
import { stepDay } from '../utils/dates';

// Written in Step 5.4 inside the Wallet's SpendingCalendar; moved here in Step 5.8 so the
// Dashboard calendar works the same way.
//
// ROVING TABINDEX: the whole calendar is ONE stop for the Tab key (not 30), and the arrow keys
// move inside it (see stepDay in utils/dates.js). Only the "active" day has tabIndex 0; every other
// day has -1. The active day is the last one the keys or a click reached, else fallbackDay.
//
//   start, end    the first and last day of the month shown ('YYYY-MM-DD')
//   fallbackDay   the day that holds the Tab stop when nothing was reached yet (the chosen day, or today)
//
// Returns:
//   dayProps(day)  spread onto each day's <button>: ref, tabIndex and onKeyDown
//   remember(day)  call on a click, so Tab comes back to the day that was clicked
export default function useCalendarKeys({ start, end, fallbackDay }) {
  const buttons = useRef(new Map()); // day -> its <button>, to move the focus
  const [reached, setReached] = useState(null);

  // A day from another month (the month was changed) no longer counts.
  const activeDay = reached && reached >= start && reached <= end ? reached : fallbackDay;

  const onKeyDown = (e, day) => {
    const next = stepDay(day, e.key, start, end);
    if (next === null) return; // Enter and Space already press the button; Tab leaves the calendar
    e.preventDefault(); // the arrows must not scroll the page as well
    setReached(next);
    buttons.current.get(next)?.focus();
  };

  const dayProps = (day) => ({
    ref: (el) => {
      if (el) buttons.current.set(day, el);
      else buttons.current.delete(day);
    },
    tabIndex: day === activeDay ? 0 : -1,
    onKeyDown: (e) => onKeyDown(e, day),
  });

  return { dayProps, remember: setReached };
}
