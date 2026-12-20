import { CPMs } from '../../data/cpm';
import { IV } from '../../data/iv';
import { LeagueCPCap } from '../../data/league';
import { Level51Mode, LevelCapNumber } from '../../data/levelCap';
import { IVFloor } from '../../data/ivFloor';
import { Pokemon, PokemonIVs, PokemonStats } from '../../data/pokedex';

import { getCP } from './getCP';
import { getLevel, limitsByCap } from './getLevel';
import { getHP } from './getStats';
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

function getScore(
  atk: number,
  def: number,
  sta: number,
  metric: RankableMetric,
) {
  if (metric === 'product') return atk * def * sta;
  if (metric === 'bulkProduct') return def * sta;
  return metric === 'atk' ? atk : metric === 'def' ? def : sta;
}

const getTiebreak = (metric: RankableMetric, cp: number, product: number) =>
  metric === 'product' ? cp : product;

// Equal scores share a rank. The tiebreak only decides display order.
const toScoredSpread = (
  spread: SpreadWithMaximizedStats,
  rankingMetric: RankableMetric,
): ScoredSpread => ({
  ...spread,
  score: getScore(
    spread.stats.atk,
    spread.stats.def,
    spread.stats.sta,
    rankingMetric,
  ),
  tiebreak: getTiebreak(rankingMetric, spread.cp, spread.product),
});

const compareSpreads = (a: ScoredSpread, b: ScoredSpread) =>
  b.score - a.score || b.tiebreak - a.tiebreak;

function scanScores(options: RankingOptions, scores?: Float64Array) {
  const { pokemon, floor, maxCP, maxLevel, minLevel, rankingMetric } = options;
  let count = 0;
  if (pokemon.battleOnlyFormOf) {
    let best: ScoredSpread | undefined;
    forEachSpread(options, (spread) => {
      const scored = toScoredSpread(spread, rankingMetric);
      if (scores) scores[count++] = scored.score;
      if (!best || compareSpreads(scored, best) < 0) best = scored;
    });
    return { best, count };
  }

  const base = pokemon.stats;
  const limits = limitsByCap[maxCP];
  // Higher IVs can only lower the legal level, so each row can scan down from this bound.
  const highest = getLevel(
    base.atk + floor,
    base.def + floor,
    base.sta + floor,
    maxCP,
    maxLevel,
  );
  let bestScore = -Infinity;
  let bestTiebreak = -Infinity;
  let bestIVs: PokemonIVs | undefined;
  for (let atk: IV = floor as IV; atk <= 15; atk++) {
    const attack = base.atk + atk;
    for (let def: IV = floor as IV; def <= 15; def++) {
      const defense = base.def + def;
      const factor = attack * attack * defense;
      let index = (highest - 1) * 2;
      for (let sta: IV = floor as IV; sta <= 15; sta++) {
        const stamina = base.sta + sta;
        while (factor * stamina >= limits[index]) index--;
        const level = 1 + index / 2;
        if (level < minLevel) break;
        const cpm = CPMs[index];
        const scaledAttack = attack * cpm;
        const scaledDefense = defense * cpm;
        const hp = getHP(stamina, cpm);
        const score = getScore(scaledAttack, scaledDefense, hp, rankingMetric);
        if (scores) scores[count++] = score;
        if (score < bestScore) continue;
        const cp = getCP(attack, defense, stamina, level);
        const product = scaledAttack * scaledDefense * hp;
        const tiebreak = getTiebreak(rankingMetric, cp, product);
        if (score === bestScore && tiebreak <= bestTiebreak) continue;
        bestScore = score;
        bestTiebreak = tiebreak;
        bestIVs = { atk, def, sta };
      }
    }
  }
  const best =
    bestIVs &&
    toScoredSpread(
      getMaximizedStats(pokemon, bestIVs, maxCP, maxLevel),
      rankingMetric,
    );
  return { best, count };
}

export function getTopSpreads(
  options: SpreadOptions,
  rankingMetrics: RankableMetric[],
) {
  const tops: ScoredSpread[] = [];
  for (const rankingMetric of rankingMetrics) {
    const { best } = scanScores({ ...options, rankingMetric });
    if (best) tops.push(best);
  }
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

function createSpreadRanker(options: RankingOptions) {
  const { pokemon, floor, maxCP, maxLevel, minLevel, rankingMetric } = options;
  const scores = new Float64Array((16 - floor) ** 3);
  const { best: rankOne, count } = scanScores(options, scores);

  const rankSpread = (ivs: PokemonIVs) => {
    if (
      !rankOne ||
      ![ivs.atk, ivs.def, ivs.sta].every(
        (iv) => Number.isInteger(iv) && iv >= floor && iv <= 15,
      )
    )
      return;
    const target = getMaximizedStats(pokemon, ivs, maxCP, maxLevel);
    if (target.level < minLevel) return;

    const { atk, def, sta } = target.stats;
    const score = getScore(atk, def, sta, rankingMetric);
    let rank = 1;
    for (let i = 0; i < count; i++) {
      rank += Number(scores[i] > score);
    }
    return toRankedSpread(target, rank, rankOne);
  };

  return { rankSpread, scores: scores.subarray(0, count) };
}

function ranksDiffer(at50: Float64Array, at51: Float64Array) {
  // Raising the cap can only add eligible spreads. Equal counts mean the
  // scores are in the same IV order, even with a minimum level.
  if (at50.length !== at51.length) return true;
  if (at50.every((score, i) => score === at51[i])) return false;

  const orderChanged = (a: number, b: number) =>
    Math.sign(at50[a] - at50[b]) !== Math.sign(at51[a] - at51[b]);

  // A single inversion or broken tie proves a change without sorting.
  for (const fraction of [1 / 2, 1 / 3, 2 / 3]) {
    const pivot = Math.floor(at50.length * fraction);
    for (let i = 0; i < at50.length; i++) {
      if (orderChanged(i, pivot)) return true;
    }
  }

  const order = Array.from(at50.keys()).sort((a, b) => at50[b] - at50[a]);
  return order.some((index, i) => i > 0 && orderChanged(index, order[i - 1]));
}

export function createCandidateRankers(
  options: Omit<RankingOptions, 'maxLevel'>,
  mode: Level51Mode,
) {
  const at50 = createSpreadRanker({ ...options, maxLevel: 50 });
  const only50 = { 50: at50.rankSpread, 51: undefined };
  if (mode === 'off') return only50;
  if (mode === 'smart') {
    // The lowest IVs reach the highest level under the league's CP cap.
    const { pokemon, floor, maxCP } = options;
    const lowest = { atk: floor, def: floor, sta: floor };
    if (getMaximizedStats(pokemon, lowest, maxCP, 51).level <= 50)
      return only50;
  }

  const at51 = createSpreadRanker({ ...options, maxLevel: 51 });
  if (mode === 'smart' && !ranksDiffer(at50.scores, at51.scores)) return only50;
  return { 50: at50.rankSpread, 51: at51.rankSpread };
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
