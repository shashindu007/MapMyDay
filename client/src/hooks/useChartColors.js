// MapMyDay · client/src/hooks/useChartColors.js
// The theme's colours for Chart.js, read from tokens.css, and read again when the theme changes.
// Steps 4.5, UI-14 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';
import { formatMinutes } from '../utils/dates';
import { minuteStep } from '../utils/insights';

// Chart.js draws on a <canvas>, and a canvas cannot use var(--text). So we read the real colour
// values from the CSS variables and hand them to the chart.
const readColors = () => {
  const style = getComputedStyle(document.documentElement);
  const v = (name) => style.getPropertyValue(name).trim();
  return {
    muted: v('--text-muted'),
    grid: v('--border'),
    plan: v('--chart-1'),
    focus: v('--water'), // focus time has one colour on every page
  };
};

export default function useChartColors() {
  const [colors, setColors] = useState(readColors);

  // ThemeContext changes data-theme on <html>. We watch that attribute itself, so we always read
  // the NEW colours (watching the React theme value could run a moment before the attribute changes).
  useEffect(() => {
    const observer = new MutationObserver(() => setColors(readColors()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return colors;
}

// The options every chart shares: theme colours, no squashed charts, whole numbers on the y axis, and
// labels that stay level: when there is no room for all of them, some are left out (a phone).
//   unit       puts a unit after the numbers: (value) => '50%'
//   max, step  the end of the y axis, and the step between its lines
export const baseOptions = (colors, { unit, max, step } = {}) => ({
  responsive: true,
  maintainAspectRatio: false, // the .chart-box decides the height
  scales: {
    x: { ticks: { color: colors.muted, maxRotation: 0, autoSkipPadding: 12 }, grid: { display: false } },
    y: { beginAtZero: true, max, ticks: { color: colors.muted, precision: 0, stepSize: step, ...(unit && { callback: unit }) }, grid: { color: colors.grid } },
  },
  ...(unit && { plugins: { tooltip: { callbacks: { label: (item) => unit(item.parsed.y) } } } }),
});

// For minutes: '1 h 30 min' instead of 90, with round steps.
export const minuteOptions = (colors, values) => baseOptions(colors, { unit: formatMinutes, step: minuteStep(Math.max(0, ...values)) });
