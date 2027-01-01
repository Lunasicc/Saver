import { Link } from 'react-router-dom';
import { CalendarCheckIcon } from '@phosphor-icons/react';
import type { RecurringBill } from '../../lib/types';
import { formatMoneyWhole } from '../../lib/format';
import { daysUntilDue } from '../../lib/bills';
import { CategoryIcon } from '../CategoryIcon';
import { EmptyState } from '../EmptyState';
import { Panel } from '../Panel';

const SHOWN = 4;
const when = (days: number) => (days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`);

/** The next few bills with a known date. */
export function ComingUp({ bills }: { bills: RecurringBill[] }) {
  const active = bills.filter((b) => b.active);
  const next = active
    .flatMap((b) => {
      const days = daysUntilDue(b);
      return days === null ? [] : [{ ...b, days }];
    })
    .sort((a, b) => a.days - b.days || b.amount - a.amount)
    .slice(0, SHOWN);

  return (
    <Panel
      title="Coming up"
      action={
        active.length > 0 && (
          <Link to="/plan?tab=bills" className="panel-link">
            All bills
          </Link>
        )
      }
    >
      {next.length === 0 ? (
        <EmptyState
          icon={CalendarCheckIcon}
          title={active.length > 0 ? 'Nothing with a set date' : 'No bills yet'}
          action={
            active.length === 0 && (
              <Link to="/plan?tab=bills" className="btn btn-primary">
                Find my bills
              </Link>
            )
          }
        />
      ) : (
        <div className="list">
          {next.map((b) => (
            <div key={b.id} className="list-row">
              <CategoryIcon name={b.category_name} color={b.category_color} icon={b.category_icon} />
              <div className="list-main">
                <div className="list-title">{b.name}</div>
                <div className="list-meta">{when(b.days)}</div>
              </div>
              <span className="amount">{formatMoneyWhole(b.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
