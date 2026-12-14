// BoothNote連携JSONの型(BoothNote側 docs/sync-format.md と同じ仕様)
export const SCHEMA_VERSION = 1;

export type CashPhase = 'opening' | 'closing';

export interface CashCount {
  phase: CashPhase;
  denomination: number;
  count: number;
}

export interface PlanListing {
  listing_id: string;
  goods_id: string;
  name: string;
  sell_price: number;
  is_set: boolean;
  thumbnail?: string;
}

export interface EventPlan {
  type: 'boothnote.event-plan';
  schema_version: number;
  exported_at: string;
  event: { id: string; name: string; date: string };
  listings: PlanListing[];
  cash_denominations: number[];
}

export interface EventResult {
  type: 'boothnote.event-result';
  schema_version: number;
  exported_at: string;
  event: { id: string };
  plan_exported_at: string;
  listings: { listing_id: string; sell_price: number; sold_quantity: number }[];
  cash_counts: CashCount[];
}

// ─── アプリ内の状態 ───────────────────────────────
// 1回の会計。items は listing_id → 個数
export interface Transaction {
  id: string;
  at: string;
  items: Record<string, number>;
  total: number;
  received?: number;
}

// 金種 → 枚数
export type CashSheet = Record<number, number>;

export interface AppState {
  plan: EventPlan | null;
  transactions: Transaction[];
  cash: Record<CashPhase, CashSheet>;
}
