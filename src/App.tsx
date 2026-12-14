import { useEffect, useState } from 'react';
import { loadState, saveState } from './logic';
import type { AppState } from './types';
import RegisterTab from './tabs/RegisterTab';
import HistoryTab from './tabs/HistoryTab';
import CashTab from './tabs/CashTab';
import SettingsTab from './tabs/SettingsTab';

type Tab = 'register' | 'history' | 'cash' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'register', label: 'レジ', icon: '🛒' },
  { id: 'history', label: '記録', icon: '📋' },
  { id: 'cash', label: 'レジ金', icon: '💴' },
  { id: 'settings', label: '設定', icon: '⚙️' },
];

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [tab, setTab] = useState<Tab>('register');
  const [saveFailed, setSaveFailed] = useState(false);
  // 会計前のカート(listing_id → 個数)。タブを切り替えても保持する
  const [cart, setCart] = useState<Record<string, number>>({});

  useEffect(() => {
    setSaveFailed(!saveState(state));
  }, [state]);

  // 初回は計画ファイルがないため設定タブを開く
  useEffect(() => {
    if (!state.plan) setTab('settings');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app">
      {saveFailed && (
        <div className="banner-error">
          端末への保存に失敗しました。設定タブから結果ファイルを書き出してください。
        </div>
      )}
      <main className="main">
        {tab === 'register' && <RegisterTab state={state} setState={setState} cart={cart} setCart={setCart} />}
        {tab === 'history' && <HistoryTab state={state} setState={setState} />}
        {tab === 'cash' && <CashTab state={state} setState={setState} />}
        {tab === 'settings' && <SettingsTab state={state} setState={setState} setCart={setCart} />}
      </main>
      <nav className="tabbar">
        {TABS.map(t => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
