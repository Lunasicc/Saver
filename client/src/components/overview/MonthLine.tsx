import { useMemo, useState } from 'react';
import type { DaySpend, RecurringBill } from '../../lib/types';
import { formatMoney, formatMoneyWhole } from '../../lib/format';
import { Panel } from '../Panel';
import { shortDate, type OverviewData } from './shared';

type Props = { data: OverviewData; lastDay: number; isCurrent: boolean };

/**
 * The month on one line: what each day cost so far, then a dot for every bill still
 * to come. The readout follows whichever day you point at.
 */
export function MonthLine({ data, lastDay, isCurrent }: Props) {
  const { days } = data.daily;
  const [picked, setPicked] = useState<number | null>(null);

  const { max, average } = useMemo(() => {
    const elapsed = days.slice(0, lastDay).map((d) => d.everyday);
    return {
      max: Math.max(...elapsed, 1),
      average: elapsed.reduce((s, v) => s + v, 0) / Math.max(elapsed.length, 1),
    };
  }, [days, lastDay]);

  const billsByDay = useMemo(() => {
    const map = new Map<number, RecurringBill[]>();
    if (!isCurrent) return map;
    for (const b of data.bills) {
      if (!b.active || b.frequency !== 'monthly' || b.due_day <= lastDay) continue;
      map.set(b.due_day, [...(map.get(b.due_day) ?? []), b]);
    }
    return map;
  }, [data.bills, isCurrent, lastDay]);

  const day = picked === null ? null : days[picked - 1];

  return (
    <Panel
      title="Day by day"
      action={
        <p className="month-readout" aria-live="polite">
          {day && picked !== null ? (
            <Readout day={day} bills={billsByDay.get(picked)} future={picked > lastDay} />
          ) : (
            <>
              <strong className="num">{formatMoneyWhole(average)}</strong> a day, without bills
            </>
          )}
        </p>
      }
    >
      <div className="month-line" onMouseLeave={() => setPicked(null)}>
        {days.map((d, i) => {
          const n = i + 1;
          const future = n > lastDay;
          const bills = billsByDay.get(n);
          const now = isCurrent && n === lastDay;
          return (
            <button
              key={d.date}
              type="button"
              className={`month-day${now ? ' month-day--now' : ''}${picked === n ? ' month-day--on' : ''}`}
              disabled={future && !bills}
              aria-label={describe(d, bills, future)}
              onMouseEnter={() => setPicked(n)}
              onFocus={() => setPicked(n)}
              onBlur={() => setPicked(null)}
              onClick={() => setPicked(n)}
            >
              <span className="month-track">
                {bills?.map((b) => (
                  <span key={b.id} className="month-bill" style={{ background: b.category_color ?? 'var(--text-3)' }} />
                ))}
                {!future && (
                  <span
                    className="month-bar"
                    style={{ height: d.everyday > 0 ? `max(6px, ${(d.everyday / max) * 100}%)` : 3, animationDelay: `${i * 14}ms` }}
                  />
                )}
              </span>
              <span className={`month-num${n % 7 === 1 || now ? ' month-num--show' : ''}`}>{n}</span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

function describe(day: DaySpend, bills: RecurringBill[] | undefined, future: boolean) {
  const due = bills?.map((b) => `${b.name} ${formatMoney(b.amount)} due`).join(', ');
  return `${shortDate(day.date)}: ${future ? (due ?? 'nothing due') : formatMoney(day.everyday)}`;
}

function Readout({ day, bills, future }: { day: DaySpend; bills?: RecurringBill[]; future: boolean }) {
  if (future) {
    if (!bills) return <>{shortDate(day.date)}</>;
    return (
      <>
        {shortDate(day.date)} <strong className="num">{formatMoneyWhole(bills.reduce((s, b) => s + b.amount, 0))}</strong>{' '}
        {bills.map((b) => b.name).join(', ')}
      </>
    );
  }
  return (
    <>
      {shortDate(day.date)} <strong className="num">{formatMoneyWhole(day.everyday)}</strong>
      {day.top && <> mostly {day.top.merchant}</>}
    </>
  );
}
