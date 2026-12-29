// Server-side loader shared by Register, Articles, Locations and Tally pages.
import { ArticleWithValue, LocationKind, TallyEntry } from '@/types';
import { getArticles, getEnrichedPriceHistory, getLocations, getLocationKinds } from './data';
import { getLatestPrices, getArticleValue } from './calculator';
import { getTallies } from './tally';
import { Attention, TallyIndex, computeAttention, indexTallies } from './tally-calc';
import { ActivityMove } from './activity';
import type { MoveItem } from '@/components/register/MoveRow';
import type { LocationSummary } from '@/components/pieces/PiecesView';

export interface PieceData {
  pieces: ArticleWithValue[];
  locationNames: string[];
  kinds: Record<string, LocationKind>;
  locations: LocationSummary[];
  tallies: TallyEntry[];
  tallyIndex: TallyIndex;
  attention: Attention;
  attentionMap: Record<string, string[]>;
  photos: Record<string, string>;
  names: Record<string, string>;
}

export async function loadPieceData(): Promise<PieceData> {
  const [articles, locationNames, tallies] = await Promise.all([
    getArticles(),
    getLocations().catch(() => [] as string[]),
    getTallies(),
  ]);
  const kinds = await getLocationKinds(locationNames);
  let latest: ReturnType<typeof getLatestPrices> = new Map();
  try {
    latest = getLatestPrices(await getEnrichedPriceHistory(articles));
  } catch {
    // values are only needed by the edit form
  }
  const pieces: ArticleWithValue[] = articles.map((a) => {
    const current_value = Math.round(getArticleValue(a, latest));
    const gain_loss = current_value - a.purchase_price;
    return {
      ...a, current_value, gain_loss,
      gain_loss_pct: a.purchase_price > 0 ? Math.round((gain_loss / a.purchase_price) * 10000) / 100 : 0,
    };
  });
  const tallyIndex = indexTallies(tallies);
  const attention = computeAttention(articles, tallyIndex);
  const attentionMap = {
    'no-bill-tag': attention.noBillTag,
    'no-photo': attention.noPhoto,
    'no-location': attention.noLocation,
    'not-tallied': attention.notTallied,
    'missing-last-tally': attention.missingLastTally,
    'no-price': pieces.filter((p) => !(p.purchase_price > 0)).map((p) => p.id),
    'not-valued': pieces.filter((p) => !(p.current_value > 0)).map((p) => p.id),
  };
  const locations: LocationSummary[] = locationNames.map((name) => ({
    name,
    kind: kinds[name],
    lastTally: tallyIndex.lastByLocation[name]?.date ?? null,
  }));
  return {
    pieces, locationNames, kinds, locations, tallies, tallyIndex, attention, attentionMap,
    photos: Object.fromEntries(articles.filter((a) => a.photo).map((a) => [a.id, a.photo!])),
    names: Object.fromEntries(articles.map((a) => [a.id, a.name])),
  };
}

// For each place, its latest moves in or out (newest first).
export function recentMovesByLocation(moves: ActivityMove[], per = 4): Record<string, MoveItem[]> {
  const out: Record<string, MoveItem[]> = {};
  for (const m of moves) {
    for (const loc of new Set([m.from, m.to])) {
      if (!loc) continue;
      (out[loc] ??= []);
      if (out[loc].length < per) out[loc].push(m);
    }
  }
  return out;
}
