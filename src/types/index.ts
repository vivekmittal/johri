export type MetalType = 'GOLD' | 'SILVER' | 'PLATINUM' | 'DIAMOND';

export interface MetalComponent {
  metal: MetalType;
  karat?: number;           // for GOLD (22, 18, 14, etc.)
  purity?: number;          // for PLATINUM (0-1 or percentage)
  clarity?: string;         // for DIAMOND (VVS, VS, SI, etc.)
  weight_grams?: number;    // for GOLD, SILVER, PLATINUM
  weight_carats?: number;   // for DIAMOND
  purchase_price?: number;  // amount paid for this metal component (INR)
}

export interface Article {
  id: string;
  name: string;
  type: string[];          // pendant, chain, earrings, ring, coin, bracelet, bangle
  purchase_date: string;   // YYYY-MM-DD
  purchase_price: number;  // INR
  metals: MetalComponent[];
  photo?: string;
  location?: string;
  // null  = explicitly marked "no bill"
  // string = invoice filename in invoices/
  // absent = not yet tagged
  invoice?: string | null;
  notes?: string;
}

export interface PriceEntry {
  date: Date;
  metal: string;
  price: number;           // INR per gram (or per carat for DIAMOND)
  currency: string;
  source: 'ledger' | 'derived'; // derived = estimated from a piece's purchase
}

export interface ArticleWithValue extends Article {
  current_value: number;
  gain_loss: number;
  gain_loss_pct: number;
}

export interface ValuePoint {
  date: string;
  value: number;
}

// One point in the per-metal history chart.
// Keys are metal names (GOLD, DIAMOND, etc.) plus 'date' and 'total'.
export interface MetalValuePoint {
  date: string;
  total: number;
  [metal: string]: number | string;
}

export interface MetalCurrentValue {
  metal: string;
  label: string;
  purchase_price: number;   // what was paid for this component
  value: number;            // current market value
  gain_loss: number;
  gain_loss_pct: number;
  pct: number;              // % share of article's current total
}

export interface MetalDistribution {
  metal: string;
  value: number;
  percentage: number;
}

export interface InvoiceSummary {
  with_invoice: number;     // current value of articles that have an invoice
  without_invoice: number;  // current value of articles explicitly marked "no bill"
  not_tagged: number;       // current value of articles not yet tagged
}

export interface DashboardSummary {
  total_invested: number;
  current_value: number;
  total_gain_loss: number;
  total_gain_loss_pct: number;
  xirr: number | null;
  metal_distribution: MetalDistribution[];
  networth_history: ValuePoint[];
  invoice_summary: InvoiceSummary;
  counts: {
    pieces: number;
    valued: number;    // have a current value
    priced: number;    // have a purchase price
    compared: number;  // both: what gain/loss covers
    xirr: number;      // both, and a purchase date
    undated: number;
  };
  compared_value: number;
  compared_cost: number;
  rates: MetalRate[];
}

export interface MetalRate {
  metal: string;
  price: number | null;
  date: string | null;  // YYYY-MM-DD
  source: PriceEntry['source'] | null;
  stale: boolean;       // older than 30 days
}

// ── Locations and tallies ────────────────────────────────────────────────────

export type LocationKind = 'bank' | 'home' | 'worn' | 'place';

// One locker visit: which pieces were seen, which were not.
export interface TallyEntry {
  date: string;          // ISO timestamp
  location: string;
  present: string[];     // article ids
  missing: string[];     // article ids
  note?: string;
}
