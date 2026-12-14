import type { Dispatch, SetStateAction } from 'react';
import { sheetTotal, yen } from '../logic';
import type { AppState, CashPhase } from '../types';

interface Props {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

const LABEL: Record<CashPhase, string> = {
  opening: '開始釣り銭',
  closing: '終了時の現金',
};

export default function CashTab({ state, setState }: Props) {
  const plan = state.plan;
  if (!plan) return <p className="empty">出品リストが未読み込みです。</p>;

  const sales = state.transactions.reduce((s, t) => s + t.total, 0);
  const opening = sheetTotal(state.cash.opening);
  const closing = sheetTotal(state.cash.closing);
  const expected = opening + sales;
  const hasClosing = Object.keys(state.cash.closing).length > 0;

  const setCount = (phase: CashPhase, denom: number, value: string) =>
    setState(s => {
      const sheet = { ...s.cash[phase] };
      if (value === '') delete sheet[denom];
      else sheet[denom] = Math.max(0, Math.floor(Number(value)));
      return { ...s, cash: { ...s.cash, [phase]: sheet } };
    });

  return (
    <>
      <header className="header">
        <div className="header-title">レジ金</div>
        <div className="header-sub">金種ごとの枚数を入力します(入力したフェーズだけPCへ送られます)</div>
      </header>

      {(['opening', 'closing'] as CashPhase[]).map(phase => (
        <section key={phase} className="panel">
          <div className="panel-head">
            <h2>{LABEL[phase]}</h2>
            <b>{yen(sheetTotal(state.cash[phase]))}</b>
          </div>
          <div className="denoms">
            {plan.cash_denominations.map(d => (
              <label key={d} className="denom">
                <span>{yen(d)}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={state.cash[phase][d] ?? ''}
                  onChange={e => setCount(phase, d, e.target.value)}
                  placeholder="0"
                />
                <span>枚</span>
              </label>
            ))}
          </div>
        </section>
      ))}

      <section className="panel">
        <div className="panel-head"><h2>照合(売上を全て現金とみなす)</h2></div>
        <div className="kv"><span>開始釣り銭</span><b>{yen(opening)}</b></div>
        <div className="kv"><span>売上合計</span><b>{yen(sales)}</b></div>
        <div className="kv"><span>あるべき現金</span><b>{yen(expected)}</b></div>
        {hasClosing && (
          <div className={`kv ${closing === expected ? 'ok' : 'ng'}`}>
            <span>実際との差</span>
            <b>{closing - expected >= 0 ? '+' : '−'}{yen(Math.abs(closing - expected))}</b>
          </div>
        )}
      </section>
    </>
  );
}
