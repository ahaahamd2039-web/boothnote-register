import { useState, type Dispatch, type SetStateAction } from 'react';
import { buildResult, emptyState, parsePlan, safeFilename, shareJson } from '../logic';
import type { AppState } from '../types';

interface Props {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  setCart: Dispatch<SetStateAction<Record<string, number>>>;
}

export default function SettingsTab({ state, setState, setCart }: Props) {
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const plan = state.plan;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const parsed = parsePlan(await file.text());
    if (!parsed.ok) {
      setMessage({ kind: 'error', text: parsed.error });
      return;
    }
    if (state.transactions.length > 0 &&
      !window.confirm('現在の会計データは消えます。先に結果ファイルを書き出しましたか？\n読み込みを続けますか？')) {
      return;
    }
    setState({ ...emptyState(), plan: parsed.plan });
    setCart({});
    setMessage({ kind: 'ok', text: `「${parsed.plan.event.name}」を読み込みました(${parsed.plan.listings.length}品)。` });
  };

  const handleExport = async () => {
    if (!plan) return;
    await shareJson(`${safeFilename(plan.event.name)}_result.json`, buildResult(state));
  };

  const handleReset = () => {
    if (!window.confirm('すべてのデータを削除します。よろしいですか？')) return;
    setState(emptyState());
    setCart({});
    setMessage(null);
  };

  return (
    <>
      <header className="header">
        <div className="header-title">設定</div>
      </header>

      <section className="panel">
        <h2>1. 出品リストを読み込む</h2>
        <p className="note">BoothNoteで書き出したJSONファイルを選びます。Discordで受け取ったファイルを「ファイルに保存」してから選んでください。</p>
        <label className="btn-primary file-btn">
          <input type="file" accept=".json,application/json" onChange={handleFile} hidden />
          ファイルを選択
        </label>
        {plan && <p className="note">現在: {plan.event.name}({plan.event.date})</p>}
        {message && <p className={message.kind === 'ok' ? 'msg-ok' : 'msg-error'}>{message.text}</p>}
      </section>

      <section className="panel">
        <h2>2. 結果を書き出す</h2>
        <p className="note">
          イベント終了後に実行し、共有シートからDiscordなどでPCへ送ります。何度書き出しても、PC側で二重に加算されません。
        </p>
        <button className="btn-primary" disabled={!plan} onClick={handleExport}>結果ファイルを書き出す</button>
      </section>

      <section className="panel">
        <h2>データ</h2>
        <p className="note">
          データはこの端末内だけに保存されます。ホーム画面に追加して使うと、Safariによる自動削除を受けにくくなります。イベント終了後は必ず結果ファイルを書き出してください。
        </p>
        <button className="btn-danger" onClick={handleReset}>すべて削除</button>
      </section>
    </>
  );
}
