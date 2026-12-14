import type { Dispatch, SetStateAction } from 'react';
import { soldCounts, yen } from '../logic';
import type { AppState } from '../types';

interface Props {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export default function HistoryTab({ state, setState }: Props) {
  const plan = state.plan;
  if (!plan) return <p className="empty">出品リストが未読み込みです。</p>;

  const sold = soldCounts(state.transactions);
  const sales = state.transactions.reduce((s, t) => s + t.total, 0);
  const nameOf = (id: string) => plan.listings.find(l => l.listing_id === id)?.name ?? '(不明)';

  const remove = (id: string) => {
    if (!window.confirm('この会計を取り消しますか？')) return;
    setState(s => ({ ...s, transactions: s.transactions.filter(t => t.id !== id) }));
  };

  return (
    <>
      <header className="header">
        <div className="header-sub">売上合計</div>
        <div className="header-title big">{yen(sales)}</div>
        <div className="header-sub">{state.transactions.length}件の会計</div>
      </header>

      <h2 className="section">商品別の販売数</h2>
      <ul className="list">
        {plan.listings.map(l => (
          <li key={l.listing_id}>
            <span>{l.name}</span>
            <b>{sold[l.listing_id] ?? 0}個</b>
          </li>
        ))}
      </ul>

      <h2 className="section">会計履歴(新しい順)</h2>
      {state.transactions.length === 0 && <p className="empty small">まだ会計がありません。</p>}
      <ul className="list">
        {[...state.transactions].reverse().map(t => (
          <li key={t.id} className="tx">
            <div className="tx-main">
              <div className="tx-time">{new Date(t.at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}</div>
              <div className="tx-items">
                {Object.entries(t.items).map(([id, q]) => `${nameOf(id)}×${q}`).join('、')}
              </div>
            </div>
            <div className="tx-side">
              <b>{yen(t.total)}</b>
              <button className="btn-link" onClick={() => remove(t.id)}>取消</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
