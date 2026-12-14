import { useState, type Dispatch, type SetStateAction } from 'react';
import { cartTotal, yen } from '../logic';
import type { AppState } from '../types';

interface Props {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  cart: Record<string, number>;
  setCart: Dispatch<SetStateAction<Record<string, number>>>;
}

const QUICK_AMOUNTS = [500, 1000, 5000, 10000];

export default function RegisterTab({ state, setState, cart, setCart }: Props) {
  const [checkout, setCheckout] = useState(false);
  const [received, setReceived] = useState('');
  const plan = state.plan;

  if (!plan) {
    return <p className="empty">設定タブで、BoothNoteの出品リストを読み込んでください。</p>;
  }

  const total = cartTotal(plan, cart);
  const count = Object.values(cart).reduce((s, q) => s + q, 0);

  const add = (id: string, diff: number) =>
    setCart(c => {
      const next = { ...c, [id]: Math.max(0, (c[id] ?? 0) + diff) };
      if (next[id] === 0) delete next[id];
      return next;
    });

  const receivedNum = received === '' ? null : Number(received);
  const change = receivedNum === null ? null : receivedNum - total;

  const confirm = () => {
    if (count === 0) return;
    setState(s => ({
      ...s,
      transactions: [
        ...s.transactions,
        {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          items: { ...cart },
          total,
          ...(receivedNum !== null ? { received: receivedNum } : {}),
        },
      ],
    }));
    setCart({});
    setReceived('');
    setCheckout(false);
  };

  return (
    <>
      <header className="header">
        <div className="header-sub">{plan.event.date}</div>
        <div className="header-title">{plan.event.name}</div>
      </header>

      <div className="grid">
        {plan.listings.map(l => {
          const q = cart[l.listing_id] ?? 0;
          return (
            <button key={l.listing_id} className={`card ${q > 0 ? 'selected' : ''}`} onClick={() => add(l.listing_id, 1)}>
              <div className="thumb">
                {l.thumbnail ? <img src={l.thumbnail} alt="" /> : <span className="thumb-empty">📦</span>}
                {q > 0 && <span className="badge">{q}</span>}
              </div>
              <div className="card-name">{l.name}</div>
              <div className="card-price">{yen(l.sell_price)}</div>
            </button>
          );
        })}
      </div>

      <div className="cartbar">
        <button className="btn-ghost" disabled={count === 0} onClick={() => setCart({})}>クリア</button>
        <div className="cart-sum">
          <div className="cart-count">{count}点</div>
          <div className="cart-total">{yen(total)}</div>
        </div>
        <button className="btn-primary" disabled={count === 0} onClick={() => setCheckout(true)}>会計</button>
      </div>

      {checkout && (
        <div className="sheet-back" onClick={e => { if (e.target === e.currentTarget) setCheckout(false); }}>
          <div className="sheet">
            <div className="sheet-body">
            <div className="sheet-title">お会計</div>
            <ul className="lines">
              {plan.listings.filter(l => cart[l.listing_id]).map(l => (
                <li key={l.listing_id}>
                  <span className="line-name">{l.name}</span>
                  <span className="stepper">
                    <button onClick={() => add(l.listing_id, -1)}>−</button>
                    <b>{cart[l.listing_id]}</b>
                    <button onClick={() => add(l.listing_id, 1)}>＋</button>
                  </span>
                  <span className="line-price">{yen(l.sell_price * cart[l.listing_id])}</span>
                </li>
              ))}
            </ul>
            <div className="total-row"><span>合計</span><b>{yen(total)}</b></div>

            <label className="field-label">お預かり(任意)</label>
            <input
              className="input"
              type="number"
              inputMode="numeric"
              min={0}
              value={received}
              onChange={e => setReceived(e.target.value)}
              placeholder="金額を入力"
            />
            <div className="quick">
              <button onClick={() => setReceived(String(total))}>ちょうど</button>
              {QUICK_AMOUNTS.map(a => (
                <button key={a} onClick={() => setReceived(String((receivedNum ?? 0) + a))}>+{a.toLocaleString()}</button>
              ))}
              <button className="quick-clear" onClick={() => setReceived('')}>クリア</button>
            </div>

            {change !== null && (
              <div className={`change ${change < 0 ? 'short' : ''}`}>
                {change < 0 ? `不足 ${yen(-change)}` : `お釣り ${yen(change)}`}
              </div>
            )}

            </div>
            <div className="sheet-actions">
              <button className="btn-ghost" onClick={() => setCheckout(false)}>戻る</button>
              <button className="btn-primary" disabled={count === 0 || (change !== null && change < 0)} onClick={confirm}>
                確定
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
