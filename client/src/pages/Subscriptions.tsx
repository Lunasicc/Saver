import { useCallback, useEffect, useState } from 'react';
import { TelevisionIcon } from '@phosphor-icons/react';
import { api } from '../lib/api';
import { useAccountFocus, withAccount } from '../lib/accountFocus';
import type { SubscriptionsReport } from '../lib/types';
import { formatDate, formatMoney, formatMoneyWhole } from '../lib/format';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { Panel } from '../components/Panel';
import { Skeleton, SkeletonList } from '../components/Skeleton';

export function Subscriptions() {
  const [months, setMonths] = useState(6);
  const [report, setReport] = useState<SubscriptionsReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { focusId } = useAccountFocus();

  const load = useCallback(() => {
    setError(null);
    // Clear stale data so a slow reload can't show the previous period's numbers.
    setReport(null);
    api
      .get<SubscriptionsReport>(withAccount(`/reports/subscriptions?months=${months}`, focusId))
      .then(setReport)
      .catch((err: Error) => setError(err.message));
  }, [months, focusId]);

  useEffect(load, [load]);

  const yearly = (report?.totalMonthlyCost ?? 0) * 12;

  return (
    <div className="stack">
      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="section-head section-head--hero">
        <div>
          <div className="hero-number hero-number--md">
            {report ? <AnimatedNumber value={report.totalMonthlyCost} splitCents /> : <Skeleton width={240} height={56} />}
          </div>
          <p className="hero-line">
            a month, or <strong className="num">{formatMoneyWhole(yearly)}</strong> a year
          </p>
        </div>
        <select value={months} aria-label="Reporting period" onChange={(e) => setMonths(Number(e.target.value))}>
          <option value={3}>Last 3 months</option>
          <option value={6}>Last 6 months</option>
          <option value={12}>Last 12 months</option>
        </select>
      </div>

      <Panel>
        {!report ? (
          !error && (
            <div>
              <SkeletonList rows={5} />
            </div>
          )
        ) : report.subscriptions.length === 0 ? (
          <EmptyState icon={TelevisionIcon} title={`None in the last ${report.months} months`} />
        ) : (
          <div>
            {report.subscriptions.map((s) => (
              <div key={s.merchant} className="tx-row sub-row">
                <CategoryIcon name={s.category_name} color={s.category_color} icon={s.category_icon} />
                <div className="list-main">
                  <div className="list-title">{s.merchant}</div>
                  <div className="list-meta">
                    Last charged {formatDate(s.last_charged)}
                  </div>
                </div>
                <span className="tx-amount amount">
                  {formatMoney(s.estimated_monthly_cost)}
                  <span className="faint small"> /mo</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
