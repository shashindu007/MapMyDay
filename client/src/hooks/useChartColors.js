// MapMyDay · client/src/hooks/useChartColors.js
// The theme's colours for Chart.js, read from tokens.css, and read again when the theme changes.
// Step 4.5 · Week 4 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';

// Chart.js draws on a <canvas>, and a canvas cannot use var(--text). So we read the real colour
// values from the CSS variables and hand them to the chart.
const readColors = () => {
  const style = getComputedStyle(document.documentElement);
  const v = (name) => style.getPropertyValue(name).trim();
  return {
    text: v('--text'),
    muted: v('--text-muted'),
    grid: v('--border'),
    surface: v('--surface'),
    series: [1, 2, 3, 4, 5, 6].map((i) => v(`--chart-${i}`)),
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

// The options every chart shares: theme colours, no squashed charts, and whole numbers on the y axis.
export const baseOptions = (colors, { scales = true } = {}) => ({
  responsive: true,
  maintainAspectRatio: false, // the .chart-box decides the height
  plugins: {
    legend: { labels: { color: colors.muted } },
  },
  ...(scales && {
    scales: {
      x: { ticks: { color: colors.muted }, grid: { color: colors.grid } },
      y: { beginAtZero: true, ticks: { color: colors.muted, precision: 0 }, grid: { color: colors.grid } },
    },
  }),
});
