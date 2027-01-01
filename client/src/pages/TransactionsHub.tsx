import { Tabs, useTab, type TabDef } from '../components/Tabs';
import { TransactionsFeed } from './Transactions';
import { ImportCsv } from './ImportCsv';
import { MerchantRules } from './MerchantRules';
import { Categories } from './Categories';

const TABS: TabDef[] = [
  { id: 'all', label: 'All' },
  { id: 'categories', label: 'Categories' },
  { id: 'import', label: 'Import' },
  { id: 'rules', label: 'Rules' },
];

export function TransactionsHub() {
  const [tab, setTab] = useTab(TABS);
  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">Transactions</h1>
        <Tabs tabs={TABS} active={tab} onSelect={setTab} label="Transactions sections" />
      </header>
      {tab === 'all' && <TransactionsFeed />}
      {tab === 'categories' && <Categories />}
      {tab === 'import' && <ImportCsv />}
      {tab === 'rules' && <MerchantRules />}
    </div>
  );
}
