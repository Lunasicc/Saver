import { Tabs, useTab, type TabDef } from '../components/Tabs';
import { FocusNote } from '../components/AccountSwitcher';
import { Budgets } from './Budgets';
import { RecurringBills } from './RecurringBills';
import { Subscriptions } from './Subscriptions';

const TABS: TabDef[] = [
  { id: 'budgets', label: 'Budgets' },
  { id: 'bills', label: 'Bills' },
  { id: 'subscriptions', label: 'Subscriptions' },
];

export function Planning() {
  const [tab, setTab] = useTab(TABS);
  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">Planning</h1>
          {tab === 'budgets' && <FocusNote detail="Budgets are shared by all accounts." />}
        </div>
        <Tabs tabs={TABS} active={tab} onSelect={setTab} label="Planning sections" />
      </header>
      {tab === 'budgets' && <Budgets />}
      {tab === 'bills' && <RecurringBills />}
      {tab === 'subscriptions' && <Subscriptions />}
    </div>
  );
}
