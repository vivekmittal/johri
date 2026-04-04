import { Article, MetalComponent, PriceEntry, ValuePoint, MetalDistribution, MetalValuePoint, MetalCurrentValue } from '@/types';

/**
 * Reverse-engineers a metal price from an article's purchase data.
 *
 * For each metal component that has all required fields (purchase_price,
 * weight/carats, karat/purity), we compute the implied price per unit on the
 * article's purchase date. These derived entries fill gaps in the price ledger.
 *
 * Derivation formulas:
 *   GOLD:     price_per_gram_24k = purchase_price / ((karat/24) * weight_grams)
 *   SILVER:   price_per_gram     = purchase_price / weight_grams
 *   PLATINUM: price_per_gram     = purchase_price / ((purity/100) * weight_grams)
 *   DIAMOND:  price_per_carat    = purchase_price / weight_carats
 */
export function deriveMetalPricesFromArticles(articles: Article[]): PriceEntry[] {
  const derived: PriceEntry[] = [];

  for (const article of articles) {
    const date = new Date(article.purchase_date);
    if (isNaN(date.getTime())) continue;

    for (const m of article.metals) {
      if (!m.purchase_price || m.purchase_price <= 0) continue;

      let price: number | null = null;

      switch (m.metal) {
        case 'GOLD':
          if (m.karat && m.weight_grams && m.weight_grams > 0) {
            price = m.purchase_price / ((m.karat / 24) * m.weight_grams);
          }
          break;
        case 'SILVER':
          if (m.weight_grams && m.weight_grams > 0) {
            price = m.purchase_price / m.weight_grams;
          }
          break;
        case 'PLATINUM':
          if (m.purity && m.weight_grams && m.weight_grams > 0) {
            const purity = m.purity > 1 ? m.purity / 100 : m.purity;
            price = m.purchase_price / (purity * m.weight_grams);
          }
          break;
        case 'DIAMOND':
          if (m.weight_carats && m.weight_carats > 0) {
            price = m.purchase_price / m.weight_carats;
          }
          break;
      }

      if (price !== null && isFinite(price) && price > 0) {
        derived.push({
          date,
          metal: m.metal,
          price: Math.round(price),
          currency: 'INR',
        });
      }
    }
  }

  return derived;
}

/**
 * Returns the most recent price for each metal from the full price history.
 */
export function getLatestPrices(entries: PriceEntry[]): Map<string, number> {
  const map = new Map<string, number>();
  // Sort oldest first so later entries overwrite earlier ones
  const sorted = [...entries].sort((a, b) => a.date.getTime() - b.date.getTime());
  for (const entry of sorted) {
    map.set(entry.metal, entry.price);
  }
  return map;
}

/**
 * Returns the most recent price for each metal as of a given date.
 */
export function getPricesAsOf(entries: PriceEntry[], asOf: Date): Map<string, number> {
  const map = new Map<string, number>();
  const sorted = [...entries]
    .filter((e) => e.date <= asOf)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  for (const entry of sorted) {
    map.set(entry.metal, entry.price);
  }
  return map;
}

/**
 * Computes the value of a single metal component given current prices.
 *
 * GOLD:     price_per_gram_24k * (karat / 24) * weight_grams
 * SILVER:   price_per_gram * weight_grams
 * PLATINUM: price_per_gram * (purity / 100 if > 1, else purity) * weight_grams
 * DIAMOND:  price_per_carat * weight_carats
 */
export function getMetalValue(metal: MetalComponent, prices: Map<string, number>): number {
  const price = prices.get(metal.metal);
  if (price === undefined) return 0;

  switch (metal.metal) {
    case 'GOLD': {
      const karat = metal.karat ?? 24;
      const weight = metal.weight_grams ?? 0;
      return price * (karat / 24) * weight;
    }
    case 'SILVER': {
      const weight = metal.weight_grams ?? 0;
      return price * weight;
    }
    case 'PLATINUM': {
      const weight = metal.weight_grams ?? 0;
      let purity = metal.purity ?? 1;
      // Normalize: if > 1 assume percentage (e.g. 95 -> 0.95)
      if (purity > 1) purity = purity / 100;
      return price * purity * weight;
    }
    case 'DIAMOND': {
      const carats = metal.weight_carats ?? 0;
      return price * carats;
    }
    default:
      return 0;
  }
}

/**
 * Computes the total value of an article given current prices.
 */
export function getArticleValue(article: Article, prices: Map<string, number>): number {
  return article.metals.reduce((sum, m) => sum + getMetalValue(m, prices), 0);
}

// ---------------------------------------------------------------------------
// XIRR via Newton-Raphson
// ---------------------------------------------------------------------------

function xnpv(
  rate: number,
  cashflows: { date: Date; amount: number }[],
  refDate: Date
): number {
  return cashflows.reduce((sum, cf) => {
    const t =
      (cf.date.getTime() - refDate.getTime()) / (365.25 * 24 * 3600 * 1000);
    return sum + cf.amount / Math.pow(1 + rate, t);
  }, 0);
}

/**
 * Computes XIRR using Newton-Raphson.
 * Cashflows: negative for investments (purchases), positive for current value.
 * Returns the annualised rate or null if it cannot converge.
 */
export function computeXIRR(
  cashflows: { date: Date; amount: number }[]
): number | null {
  if (cashflows.length < 2) return null;

  const sorted = [...cashflows].sort((a, b) => a.date.getTime() - b.date.getTime());
  const refDate = sorted[0].date;

  let rate = 0.1;
  for (let i = 0; i < 200; i++) {
    const f = xnpv(rate, sorted, refDate);
    const df =
      (xnpv(rate + 0.001, sorted, refDate) - f) / 0.001;
    if (Math.abs(df) < 1e-10) break;
    const newRate = rate - f / df;
    if (Math.abs(newRate - rate) < 1e-7) return newRate;
    rate = newRate;
    // Guard against divergence
    if (!isFinite(rate) || rate < -0.999) return null;
  }
  return isFinite(rate) ? rate : null;
}

// ---------------------------------------------------------------------------
// Networth history
// ---------------------------------------------------------------------------

/**
 * Computes portfolio value at each price-change date.
 * Only includes articles that have been purchased on or before that date.
 */
export function computeNetworthHistory(
  articles: Article[],
  priceHistory: PriceEntry[]
): ValuePoint[] {
  // Collect unique dates from price history
  const uniqueDates = Array.from(
    new Set(priceHistory.map((e) => e.date.getTime()))
  )
    .sort((a, b) => a - b)
    .map((t) => new Date(t));

  return uniqueDates.map((date) => {
    const prices = getPricesAsOf(priceHistory, date);
    const purchasedArticles = articles.filter(
      (a) => new Date(a.purchase_date) <= date
    );
    const value = purchasedArticles.reduce(
      (sum, a) => sum + getArticleValue(a, prices),
      0
    );
    return {
      date: date.toISOString().split('T')[0],
      value: Math.round(value),
    };
  });
}

// ---------------------------------------------------------------------------
// Metal distribution
// ---------------------------------------------------------------------------

/**
 * Computes the value breakdown by metal type across all articles.
 */
export function computeMetalDistribution(
  articles: Article[],
  prices: Map<string, number>
): MetalDistribution[] {
  const metalValues = new Map<string, number>();

  for (const article of articles) {
    for (const metal of article.metals) {
      const val = getMetalValue(metal, prices);
      metalValues.set(metal.metal, (metalValues.get(metal.metal) ?? 0) + val);
    }
  }

  const total = Array.from(metalValues.values()).reduce((s, v) => s + v, 0);
  if (total === 0) return [];

  return Array.from(metalValues.entries()).map(([metal, value]) => ({
    metal,
    value: Math.round(value),
    percentage: Math.round((value / total) * 10000) / 100,
  }));
}

// ---------------------------------------------------------------------------
// Article value history (one point per price-change date)
// ---------------------------------------------------------------------------

/**
 * Computes the value of a single article at each date in the price history
 * where a price exists for at least one of its metals, and the article has
 * already been purchased.
 */
export function computeArticleValueHistory(
  article: Article,
  priceHistory: PriceEntry[]
): ValuePoint[] {
  const purchaseDate = new Date(article.purchase_date);

  const uniqueDates = Array.from(
    new Set(priceHistory.map((e) => e.date.getTime()))
  )
    .sort((a, b) => a - b)
    .map((t) => new Date(t))
    .filter((d) => d >= purchaseDate);

  return uniqueDates.map((date) => {
    const prices = getPricesAsOf(priceHistory, date);
    const value = getArticleValue(article, prices);
    return {
      date: date.toISOString().split('T')[0],
      value: Math.round(value),
    };
  });
}

/**
 * Per-metal value history for an article.
 * Returns one point per price-change date with a value for each metal component.
 * Metals with missing prices on a given date carry forward the last known value.
 */
export function computeArticleMetalValueHistory(
  article: Article,
  priceHistory: PriceEntry[]
): MetalValuePoint[] {
  const purchaseDate = new Date(article.purchase_date);
  const uniqueDates = Array.from(
    new Set(priceHistory.map((e) => e.date.getTime()))
  )
    .sort((a, b) => a - b)
    .map((t) => new Date(t))
    .filter((d) => d >= purchaseDate);

  return uniqueDates.map((date) => {
    const prices = getPricesAsOf(priceHistory, date);
    const point: MetalValuePoint = { date: date.toISOString().split('T')[0], total: 0 };
    for (const metal of article.metals) {
      const val = Math.round(getMetalValue(metal, prices));
      const key = metalLabel(metal);
      point[key] = (point[key] as number ?? 0) + val;
      point.total += val;
    }
    return point;
  });
}

/**
 * Current value breakdown per metal component, including per-metal gain/loss.
 */
export function computeArticleMetalValues(
  article: Article,
  prices: Map<string, number>
): MetalCurrentValue[] {
  const total = getArticleValue(article, prices);
  return article.metals.map((m) => {
    const value = Math.round(getMetalValue(m, prices));
    const purchase_price = m.purchase_price ?? 0;
    const gain_loss = value - purchase_price;
    const gain_loss_pct = purchase_price > 0
      ? Math.round((gain_loss / purchase_price) * 10000) / 100
      : 0;
    return {
      metal: m.metal,
      label: metalLabel(m),
      purchase_price,
      value,
      gain_loss,
      gain_loss_pct,
      pct: total > 0 ? Math.round((value / total) * 1000) / 10 : 0,
    };
  });
}

function metalLabel(m: MetalComponent): string {
  switch (m.metal) {
    case 'GOLD':     return `Gold ${m.karat ?? 24}K`;
    case 'SILVER':   return 'Silver';
    case 'PLATINUM': return `Platinum ${m.purity ?? ''}%`.trim();
    case 'DIAMOND':  return m.clarity ? `Diamond (${m.clarity})` : 'Diamond';
    default:         return m.metal;
  }
}
