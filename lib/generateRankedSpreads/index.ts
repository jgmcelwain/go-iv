import { LeagueCPCap } from '../../data/league';
import { LevelCapNumber } from '../../data/levelCap';
import { IVFloor } from '../../data/ivFloor';
import { Pokemon, PokemonIVs, PokemonStats } from '../../data/pokedex';

import { getMaximizedStats } from './getMaximizedStats';
import { forEachIVSpread } from './getIVSpreads';
import { RankableMetric } from '../../data/stat';

export type ComparableToMax = {
  value: number;
  percentOfMax: number;
};
export type SpreadWithMaximizedStats = {
  ivs: PokemonIVs;
  cp: number;
  level: number;
  product: number;
  bulkProduct: number;
  stats: PokemonStats;
};
export type RankedSpread = {
  ivs: PokemonIVs;
  cp: number;
  level: number;
  rank: number;
  product: ComparableToMax;
  bulkProduct: ComparableToMax;
  stats: {
    atk: ComparableToMax;
    def: ComparableToMax;
    sta: ComparableToMax;
  };
};

type ScoredSpread = SpreadWithMaximizedStats & {
  score: number;
  tiebreak: number;
};

type RankingOptions = {
  pokemon: Pokemon;
  floor: IVFloor;
  maxCP: LeagueCPCap;
  maxLevel: LevelCapNumber;
  minLevel: number;
  rankingMetric: RankableMetric;
};

export function findSpread<T extends { ivs: PokemonIVs }>(
  spreads: readonly T[],
  { atk, def, sta }: PokemonIVs,
) {
  return spreads.find(
    ({ ivs }) => ivs.atk === atk && ivs.def === def && ivs.sta === sta,
  );
}

export const getMetricPercent = (
  spread: RankedSpread,
  rankingMetric: RankableMetric,
) =>
  rankingMetric === 'product' || rankingMetric === 'bulkProduct'
    ? spread[rankingMetric].percentOfMax
    : spread.stats[rankingMetric].percentOfMax;

const compareToMax = (value: number, max: number): ComparableToMax => ({
  value,
  percentOfMax: value / max,
});

type SpreadOptions = Omit<RankingOptions, 'rankingMetric'>;

function forEachSpread(
  { pokemon, floor, maxCP, maxLevel, minLevel }: SpreadOptions,
  visit: (spread: SpreadWithMaximizedStats) => void,
) {
  forEachIVSpread(floor, (ivs) => {
    const spread = getMaximizedStats(pokemon, ivs, maxCP, maxLevel);
    if (spread.level >= minLevel) visit(spread);
  });
}

const getScore = (spread: SpreadWithMaximizedStats, metric: RankableMetric) =>
  metric === 'product' || metric === 'bulkProduct'
    ? spread[metric]
    : spread.stats[metric];

// Equal scores share a rank. The tiebreak only decides display order.
const getTiebreak = (
  spread: SpreadWithMaximizedStats,
  metric: RankableMetric,
) => (metric === 'product' ? spread.cp : spread.product);

const toScoredSpread = (
  spread: SpreadWithMaximizedStats,
  rankingMetric: RankableMetric,
): ScoredSpread => ({
  ...spread,
  score: getScore(spread, rankingMetric),
  tiebreak: getTiebreak(spread, rankingMetric),
});

const compareSpreads = (a: ScoredSpread, b: ScoredSpread) =>
  b.score - a.score || b.tiebreak - a.tiebreak;

function pickTop(
  best: ScoredSpread | undefined,
  spread: SpreadWithMaximizedStats,
  metric: RankableMetric,
  score = getScore(spread, metric),
) {
  if (
    !best ||
    score > best.score ||
    (score === best.score && getTiebreak(spread, metric) > best.tiebreak)
  ) {
    return toScoredSpread(spread, metric);
  }
  return best;
}

export function getTopSpreads(
  options: SpreadOptions,
  rankingMetrics: RankableMetric[],
) {
  const tops: ScoredSpread[] = [];
  forEachSpread(options, (spread) => {
    for (let i = 0; i < rankingMetrics.length; i++) {
      tops[i] = pickTop(tops[i], spread, rankingMetrics[i]);
    }
  });
  return tops;
}

const toRankedSpread = (
  spread: SpreadWithMaximizedStats,
  rank: number,
  rankOne: SpreadWithMaximizedStats,
): RankedSpread => ({
  rank,
  ivs: spread.ivs,
  cp: spread.cp,
  level: spread.level,
  stats: {
    atk: compareToMax(spread.stats.atk, rankOne.stats.atk),
    def: compareToMax(spread.stats.def, rankOne.stats.def),
    sta: compareToMax(spread.stats.sta, rankOne.stats.sta),
  },
  product: compareToMax(spread.product, rankOne.product),
  bulkProduct: compareToMax(spread.bulkProduct, rankOne.bulkProduct),
});

export function generateRankedSpreads(options: RankingOptions) {
  const spreads: ScoredSpread[] = [];
  forEachSpread(options, (spread) => {
    spreads.push(toScoredSpread(spread, options.rankingMetric));
  });
  spreads.sort(compareSpreads);

  let rank = 1;
  return spreads.map((spread, i) => {
    if (i > 0 && spread.score !== spreads[i - 1].score) rank = i + 1;
    return toRankedSpread(spread, rank, spreads[0]);
  });
}

export function createSpreadRanker(options: RankingOptions) {
  const { pokemon, floor, maxCP, maxLevel, minLevel, rankingMetric } = options;
  const scores = new Float64Array((16 - floor) ** 3);
  let count = 0;
  let rankOne: ScoredSpread | undefined;

  forEachSpread(options, (spread) => {
    const score = getScore(spread, rankingMetric);
    scores[count++] = score;
    rankOne = pickTop(rankOne, spread, rankingMetric, score);
  });

  return (ivs: PokemonIVs) => {
    if (
      !rankOne ||
      ![ivs.atk, ivs.def, ivs.sta].every(
        (iv) => Number.isInteger(iv) && iv >= floor && iv <= 15,
      )
    )
      return;
    const target = getMaximizedStats(pokemon, ivs, maxCP, maxLevel);
    if (target.level < minLevel) return;

    const score = getScore(target, rankingMetric);
    let rank = 1;
    for (let i = 0; i < count; i++) {
      rank += Number(scores[i] > score);
    }
    return toRankedSpread(target, rank, rankOne);
  };
}

const CACHE_LIMIT = 6;
const cache = new Map<string, readonly RankedSpread[]>();

export function getRankedSpreads(
  options: RankingOptions,
): readonly RankedSpread[] {
  const { pokemon, floor, maxCP, maxLevel, minLevel, rankingMetric } = options;
  const key = [pokemon.id, floor, maxCP, maxLevel, minLevel, rankingMetric]
    .map(String)
    .join('|');

  const cached = cache.get(key);
  if (cached) {
    cache.delete(key);
    cache.set(key, cached);
    return cached;
  }

  const spreads = generateRankedSpreads(options);
  if (cache.size >= CACHE_LIMIT) {
    const oldestKey = cache.keys().next().value as string;
    cache.delete(oldestKey);
  }
  cache.set(key, spreads);
  return spreads;
}
