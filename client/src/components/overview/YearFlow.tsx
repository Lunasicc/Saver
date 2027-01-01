import { useMemo, useState } from 'react';
import type { TrendPoint } from '../../lib/types';
import { currentMonth, formatMoneyWhole, monthLong, monthShort, shiftMonth } from '../../lib/format';
import { Panel } from '../Panel';

/** Twelve months of money in and out. Each month is a button that takes you there. */
export function YearFlow({ trends, month, onSelect }: { trends: TrendPoint[]; month: string; onSelect: (m: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);

  const series = useMemo(() => {
    const byMonth = new Map(trends.map((t) => [t.month, t]));
    // Ends at the current month, or at the selected month if that's older than a year.
    const end = currentMonth() > shiftMonth(month, 11) ? month : currentMonth();
    return Array.from({ length: 12 }, (_, i) => {
      const m = shiftMonth(end, i - 11);
      const t = byMonth.get(m);
      return { month: m, income: t?.income ?? 0, spend: t?.spend ?? 0 };
    });
  }, [trends, month]);

  const peak = Math.max(...series.flatMap((p) => [p.income, p.spend]), 1);
  const shown = series.find((p) => p.month === (hover ?? month)) ?? series[series.length - 1];
  const net = shown.income - shown.spend;

  return (
    <Panel
      title="In and out"
      action={
        <p className="month-readout" aria-live="polite">
          {monthShort(shown.month)} {net < 0 ? 'overspent' : 'kept'}{' '}
          <strong className={`num ${net < 0 ? 'amount--bad' : 'amount--in'}`}>{formatMoneyWhole(Math.abs(net))}</strong>
        </p>
      }
    >
      <div className="year" onMouseLeave={() => setHover(null)}>
        {series.map((p, i) => (
          <button
            key={p.month}
            type="button"
            className={`year-month${p.month === month ? ' year-month--on' : ''}`}
            aria-current={p.month === month ? 'date' : undefined}
            aria-label={`${monthLong(p.month)}: ${formatMoneyWhole(p.income)} in, ${formatMoneyWhole(p.spend)} out`}
            onMouseEnter={() => setHover(p.month)}
            onFocus={() => setHover(p.month)}
            onBlur={() => setHover(null)}
            onClick={() => onSelect(p.month)}
          >
            <span className="year-track">
              <span className="year-in" style={{ height: `${(p.income / peak) * 100}%`, animationDelay: `${i * 30}ms` }} />
              <span className="year-out" style={{ height: `${(p.spend / peak) * 100}%`, animationDelay: `${i * 30 + 60}ms` }} />
            </span>
            <span className="year-label">{monthShort(p.month).slice(0, 3)}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
