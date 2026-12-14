import {
  SCHEMA_VERSION,
  type AppState, type CashCount, type CashPhase, type EventPlan, type EventResult, type Transaction,
} from './types';

export const STORAGE_KEY = 'boothnote-register:v1';

export const emptyState = (): AppState => ({
  plan: null,
  transactions: [],
  cash: { opening: {}, closing: {} },
});

export const yen = (n: number) => `¥${n.toLocaleString('ja-JP')}`;

// ─── 永続化 ───────────────────────────────────────
export const loadState = (): AppState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const s = JSON.parse(raw) as Partial<AppState>;
    return {
      plan: s.plan ?? null,
      transactions: Array.isArray(s.transactions) ? s.transactions : [],
      cash: {
        opening: s.cash?.opening ?? {},
        closing: s.cash?.closing ?? {},
      },
    };
  } catch {
    return emptyState();
  }
};

// 保存に失敗した場合は false を返す(容量超過など)
export const saveState = (state: AppState): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
};

// ─── 集計 ─────────────────────────────────────────
// 各出品の累計販売数(会計履歴から算出する)
export const soldCounts = (txs: Transaction[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const t of txs) {
    for (const [id, q] of Object.entries(t.items)) out[id] = (out[id] ?? 0) + q;
  }
  return out;
};

export const cartTotal = (plan: EventPlan, cart: Record<string, number>): number =>
  plan.listings.reduce((s, l) => s + l.sell_price * (cart[l.listing_id] ?? 0), 0);

export const sheetTotal = (sheet: Record<number, number>): number =>
  Object.entries(sheet).reduce((s, [d, c]) => s + Number(d) * c, 0);

// ─── 計画ファイルの検証 ───────────────────────────
const isNonNegInt = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0;

export const parsePlan = (text: string): { ok: true; plan: EventPlan } | { ok: false; error: string } => {
  let d: Partial<EventPlan> | null;
  try {
    d = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSONとして読み込めません。' };
  }
  if (!d || typeof d !== 'object') return { ok: false, error: 'ファイルの形式が正しくありません。' };
  if (d.type !== 'boothnote.event-plan') return { ok: false, error: 'BoothNoteの出品リストではありません。' };
  if (d.schema_version !== SCHEMA_VERSION) return { ok: false, error: `未対応のバージョンです(${String(d.schema_version)})。` };
  if (!d.event?.id || !Array.isArray(d.listings) || !Array.isArray(d.cash_denominations)) {
    return { ok: false, error: '必要な項目が不足しています。' };
  }
  for (const l of d.listings) {
    if (!l || typeof l.listing_id !== 'string' || typeof l.name !== 'string' || !isNonNegInt(l.sell_price)) {
      return { ok: false, error: '出品データに不正な項目があります。' };
    }
  }
  if (!d.cash_denominations.every(isNonNegInt)) return { ok: false, error: '金種が不正です。' };
  return { ok: true, plan: d as EventPlan };
};

// ─── 結果ファイルの生成 ───────────────────────────
export const buildResult = (state: AppState): EventResult => {
  const plan = state.plan!;
  const sold = soldCounts(state.transactions);
  const cash_counts: CashCount[] = [];
  (['opening', 'closing'] as CashPhase[]).forEach(phase => {
    const sheet = state.cash[phase];
    // 1つでも入力があるフェーズのみ出力する(未入力のフェーズでPC側を上書きしない)
    if (Object.keys(sheet).length === 0) return;
    plan.cash_denominations.forEach(d => {
      cash_counts.push({ phase, denomination: d, count: sheet[d] ?? 0 });
    });
  });
  return {
    type: 'boothnote.event-result',
    schema_version: SCHEMA_VERSION,
    exported_at: new Date().toISOString(),
    event: { id: plan.event.id },
    plan_exported_at: plan.exported_at,
    listings: plan.listings.map(l => ({
      listing_id: l.listing_id,
      sell_price: l.sell_price,
      sold_quantity: sold[l.listing_id] ?? 0,
    })),
    cash_counts,
  };
};

export const safeFilename = (s: string) => s.replace(/[\\/:*?"<>|\s]+/g, '_');

// 共有シート(iPhone)で送る。非対応ならダウンロードにフォールバックする
export const shareJson = async (filename: string, data: unknown): Promise<void> => {
  const text = JSON.stringify(data, null, 2);
  const file = new File([text], filename, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return; // ユーザーが閉じた
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
