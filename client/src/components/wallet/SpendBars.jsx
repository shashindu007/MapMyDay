// MapMyDay · client/src/components/wallet/SpendBars.jsx
// Where the money went: one bar for each category, the biggest first.
// UI-13 · docs/design/UI-13-wallet.md

import BarList from '../common/BarList';
import ChartTable from '../common/ChartTable';
import { formatMoney } from '../../utils/money';
import { percentOf } from '../../utils/walletSummary';

// rows: from summarizeMonth(), already sorted by amount. colorOf(row): the same colour as in Budgets.
export default function SpendBars({ title, rows, total, colorOf, currency, emptyText }) {
  const spent = rows.filter((row) => row.spent_cents > 0);
  const money = (cents) => formatMoney(cents, currency);
  // A small amount is not "0%" of the money: it is under 1%.
  const share = (cents) => (cents * 100 < total ? 'under 1%' : `${percentOf(cents, total)}%`);

  return (
    <section className="card spend-bars-card" aria-labelledby="spend-bars-title">
      <h2 id="spend-bars-title" className="chart-title">
        {title}
      </h2>
      {spent.length === 0 ? (
        <p className="chart-empty">{emptyText}</p>
      ) : (
        <>
          <BarList
            rows={spent.map((row) => ({
              key: row.key,
              name: row.name,
              value: (
                <>
                  <strong>{money(row.spent_cents)}</strong> {share(row.spent_cents)}
                </>
              ),
              bars: [{ size: row.spent_cents, color: colorOf(row) }],
            }))}
          />
          <ChartTable
            columns={['Category', 'Spent', 'Share']}
            rows={spent.map((row) => [row.name, money(row.spent_cents), share(row.spent_cents)])}
          />
        </>
      )}
    </section>
  );
}
