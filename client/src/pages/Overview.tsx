import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRightIcon, BankIcon, FileCsvIcon, PencilSimpleIcon, type Icon } from '@phosphor-icons/react';
import { api } from '../lib/api';
import type {
  Account,
  Budget,
  CategoryHistory,
  DailySpending,
  MonthlySnapshot,
  RecurringBill,
  Summary,
  TopSpending,
  TrendPoint,
} from '../lib/types';
import { currentMonth, daysInMonth, formatMoneyWhole, monthName, today } from '../lib/format';
import { onDataChanged } from '../lib/events';
import { useAccountFocus, withAccount } from '../lib/accountFocus';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ErrorBanner } from '../components/ErrorBanner';
import { MonthStepper } from '../components/MonthStepper';
import { Skeleton } from '../components/Skeleton';
import { ComingUp } from '../components/overview/ComingUp';
import { MonthLine } from '../components/overview/MonthLine';
import { Mural } from '../components/overview/Mural';
import { TopPlaces } from '../components/overview/TopPlaces';
import { YearFlow } from '../components/overview/YearFlow';
import type { OverviewData } from '../components/overview/shared';

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function Overview() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('month');
  const month = requested && MONTH_RE.test(requested) && requested <= currentMonth() ? requested : currentMonth();

  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { focusId, focus } = useAccountFocus();

  const setMonth = useCallback(
    (next: string) => {
      const p = new URLSearchParams(params);
      if (next === currentMonth()) p.delete('month');
      else p.set('month', next);
      setParams(p, { replace: true });
    },
    [params, setParams]
  );

  const load = useCallback(
    async (isStale: () => boolean = () => false) => {
      setError(null);
      try {
        const at = (path: string) => withAccount(path, focusId);
        const [snapshot, budgets, trends, summary, bills, accounts, top, daily, history] = await Promise.all([
          api.get<MonthlySnapshot>(at(`/reports/monthly-snapshot?month=${month}`)),
          api.get<Budget[]>(at(`/budgets?month=${month}`)),
          api.get<TrendPoint[]>(at('/reports/trends?months=36')),
          api.get<Summary>(at('/reports/summary')),
          api.get<RecurringBill[]>(at('/recurring-bills')),
          api.get<Account[]>('/accounts'),
          api.get<TopSpending>(at(`/reports/top-spending?month=${month}`)),
          api.get<DailySpending>(at(`/reports/daily?month=${month}`)),
          api.get<CategoryHistory>(at(`/reports/category-history?month=${month}&months=6`)),
        ]);
        // Stepping quickly through months: only the latest one may paint.
        if (isStale()) return;
        setData({ snapshot, budgets, trends, summary, bills, top, daily, history, accountCount: accounts.length, focusId });
      } catch (err) {
        if (!isStale()) setError((err as Error).message);
      }
    },
    [month, focusId]
  );

  useEffect(() => {
    let stale = false;
    void load(() => stale);
    return () => {
      stale = true;
    };
  }, [load]);
  useEffect(() => onDataChanged(() => void load()), [load]);

  if (!data) {
    return error ? <ErrorBanner message={error} onRetry={() => void load()} /> : <OverviewSkeleton />;
  }
  if (data.accountCount === 0) return <Welcome />;

  // The old month stays up, and the stripes morph from it, until the new one arrives.
  const shown = data.snapshot.month;
  const isCurrent = shown === currentMonth();
  const lastDay = isCurrent ? Number(today().slice(8, 10)) : daysInMonth(shown);

  return (
    <div className="overview" aria-busy={shown !== month || data.focusId !== focusId}>
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      <Mural data={data} month={shown}>
        <MuralHead data={data} isCurrent={isCurrent} lastDay={lastDay} focusName={focus?.name ?? null}>
          <h1 className="sr-only">{`Spending in ${monthName(shown)}`}</h1>
          <MonthStepper month={month} onChange={setMonth} />
        </MuralHead>
      </Mural>
      <div className="sections">
        <div className="split">
          <MonthLine data={data} lastDay={lastDay} isCurrent={isCurrent} />
          <ComingUp bills={data.bills} />
        </div>
        <div className="split">
          <TopPlaces data={data} />
          <YearFlow trends={data.trends} month={month} onSelect={setMonth} />
        </div>
      </div>
    </div>
  );
}

/* ---------- The number, whether it's normal, and what's left ---------- */

function MuralHead({
  data,
  isCurrent,
  lastDay,
  focusName,
  children,
}: {
  data: OverviewData;
  isCurrent: boolean;
  lastDay: number;
  focusName: string | null;
  children: React.ReactNode;
}) {
  const { snapshot, budgets, summary } = data;
  const budgeted = budgets.reduce((s, b) => s + b.amount, 0);
  const left = budgeted - budgets.reduce((s, b) => s + b.spent, 0);
  const daysLeft = daysInMonth(snapshot.month) - lastDay + 1;

  return (
    <div className="mural-head-inner">
      <div>
        {children}
        <div className="hero-number">
          <AnimatedNumber value={snapshot.spend} splitCents />
        </div>
        <Pace data={data} isCurrent={isCurrent} lastDay={lastDay} />
      </div>
      <dl className="facts">
        <div>
          <dt>In</dt>
          <dd className="num">{formatMoneyWhole(snapshot.income)}</dd>
        </div>
        <div>
          <dt>{snapshot.net < 0 ? 'Overspent' : 'Kept'}</dt>
          <dd className={`num ${snapshot.net < 0 ? 'amount--bad' : 'amount--in'}`}>{formatMoneyWhole(Math.abs(snapshot.net))}</dd>
        </div>
        <div>
          <dt>{focusName ? 'Balance' : 'Net worth'}</dt>
          <dd className="num">{formatMoneyWhole(summary.netWorth)}</dd>
        </div>
        <Link to="/plan">
          <dt>{budgeted <= 0 ? 'Budget' : left < 0 ? 'Over budget' : 'Left in budget'}</dt>
          <dd className={`num${left < 0 ? ' amount--bad' : ''}`}>
            {budgeted <= 0 ? 'Set one' : formatMoneyWhole(Math.abs(left))}
            {isCurrent && left > 0 && <small>{formatMoneyWhole(left / daysLeft)} a day</small>}
          </dd>
        </Link>
      </dl>
    </div>
  );
}

/**
 * Like for like: a month in progress is compared with the same day last month,
 * never with the whole of it.
 */
function Pace({ data, isCurrent, lastDay }: { data: OverviewData; isCurrent: boolean; lastDay: number }) {
  const { daily, snapshot } = data;
  const before = isCurrent
    ? daily.previous.slice(0, lastDay).reduce((s, d) => s + d.total, 0)
    : snapshot.previous.spend;
  const name = monthName(snapshot.previousMonth);
  if (snapshot.previous.spend <= 0) return <p className="hero-line">spent</p>;
  const diff = snapshot.spend - before;
  if (Math.abs(diff) < 1) return <p className="hero-line">spent, level with {name}</p>;
  return (
    <p className="hero-line">
      spent, <strong className={`num ${diff > 0 ? 'amount--bad' : 'amount--in'}`}>{formatMoneyWhole(Math.abs(diff))}</strong>{' '}
      {diff > 0 ? 'more' : 'less'} than {isCurrent ? `this time in ${name}` : name}
    </p>
  );
}

/* ---------- First run ---------- */

const START_OPTIONS: { to: string; icon: Icon; title: string; note: string; color: string }[] = [
  { to: '/accounts?add=bank', icon: BankIcon, title: 'Connect your bank', note: 'Any NZ bank, about 3 minutes', color: '#ff5a1f' },
  { to: '/accounts?add=csv', icon: FileCsvIcon, title: 'Import a statement', note: 'A CSV from your internet banking', color: '#ffb21a' },
  { to: '/accounts?add=manual', icon: PencilSimpleIcon, title: 'Track by hand', note: 'Cash, savings jars, anything', color: '#ff8fbc' },
];

function Welcome() {
  return (
    <div className="welcome">
      <h1 className="hero-number hero-number--md">See where your money goes</h1>
      <p className="hero-line">Everything stays on this computer.</p>
      <div className="welcome-stripes">
        {START_OPTIONS.map(({ to, icon: Glyph, title, note, color }, i) => (
          <Link key={to} to={to} style={{ background: color, animationDelay: `${i * 90}ms` }}>
            <Glyph size={32} weight="fill" />
            <span className="welcome-title">{title}</span>
            <span className="welcome-note">{note}</span>
            <ArrowRightIcon size={24} weight="bold" className="welcome-arrow" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="stack">
      <Skeleton width={190} height={36} />
      <Skeleton width={340} height={80} />
      <Skeleton width={260} height={18} />
    </div>
  );
}
