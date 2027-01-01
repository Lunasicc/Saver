import { useState } from 'react';
import { StorefrontIcon } from '@phosphor-icons/react';
import { formatMoneyWhole } from '../../lib/format';
import { EmptyState } from '../EmptyState';
import { Panel } from '../Panel';
import { Segmented } from '../Segmented';
import { plural, shortDate, type OverviewData } from './shared';

const COLLAPSED = 5;

/** Everyday spending by place, or the biggest single purchases. Bills never appear here. */
export function TopPlaces({ data }: { data: OverviewData }) {
  const [view, setView] = useState<'places' | 'purchases'>('places');
  const [showAll, setShowAll] = useState(false);

  const rows =
    view === 'places'
      ? data.top.places.map((p) => ({
          key: p.merchant,
          name: p.merchant,
          note: p.count === 1 ? shortDate(p.last_date) : plural(p.count, 'visit'),
          amount: p.total,
          color: p.category_color,
        }))
      : data.top.spends.map((s) => ({
          key: String(s.id),
          name: s.merchant,
          note: shortDate(s.date),
          amount: s.amount,
          color: s.category_color,
        }));
  const peak = Math.max(...rows.map((r) => r.amount), 1);

  return (
    <Panel
      title="Everyday spending"
      action={
        <Segmented
          label="Group by"
          value={view}
          onChange={setView}
          options={[
            { id: 'places', label: 'Places' },
            { id: 'purchases', label: 'Purchases' },
          ]}
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState icon={StorefrontIcon} title="Nothing yet" />
      ) : (
        <>
          <ol className="places">
            {rows.slice(0, showAll ? rows.length : COLLAPSED).map((r, i) => (
              <li key={`${view}-${r.key}`}>
                <div className="places-line">
                  <span className="list-title">{r.name}</span>
                  <span className="list-meta">{r.note}</span>
                  <span className="amount">{formatMoneyWhole(r.amount)}</span>
                </div>
                <div
                  className="places-stripe"
                  style={{ width: `${(r.amount / peak) * 100}%`, background: r.color ?? 'var(--text-3)', animationDelay: `${i * 45}ms` }}
                />
              </li>
            ))}
          </ol>
          {rows.length > COLLAPSED && (
            <button className="btn btn-secondary btn-sm" style={{ marginTop: 20 }} onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer' : `Show all ${rows.length}`}
            </button>
          )}
        </>
      )}
    </Panel>
  );
}
