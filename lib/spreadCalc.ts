import { IVFloor } from '../data/ivFloor';
import { LeagueCPCap } from '../data/league';
import { LevelCapNumber } from '../data/levelCap';
import { FAST_MOVES, MOVES, MOVESETS, MoveID } from '../data/moves';
import { RankableMetric } from '../data/stat';
import {
  Pokemon,
  PokemonID,
  PokemonIVs,
  getPokemonByID,
} from '../data/pokedex';

import {
  SHADOW_ATTACK,
  SHADOW_DEFENSE,
  getAttackNeeded,
  getDamage,
  getDefenseNeeded,
  getMovePower,
  getStageBoost,
} from './damage';
import {
  RankedSpread,
  SpreadWithMaximizedStats,
  getRankedSpreads,
  getTopSpreads,
} from './generateRankedSpreads';
import { getMaximizedStats } from './generateRankedSpreads/getMaximizedStats';

export type Chasing = 'attack' | 'defense' | 'priority' | 'survive';

export type Hit = { move: MoveID; count: number };

export const NO_STAGES = {
  yourAttack: 0,
  yourDefense: 0,
  theirAttack: 0,
  theirDefense: 0,
};

export type Criterion = {
  enabled: boolean;
  opponent: PokemonID;
  shadow: boolean;
  ivs: PokemonIVs | null;
  levelCap: LevelCapNumber;
  chasing: Chasing;
  move: MoveID;
  damage: number | null;
  stages: typeof NO_STAGES;
  hits?: Hit[];
  shielded?: number;
};

export type Battler = { pokemon: Pokemon; shadow: boolean };

export type DamageOption = {
  damage: number;
  statNeeded: number;
  spreadCount: number;
};

export type CriterionResult = {
  opponent: Pokemon;
  opponentShadow: boolean;
  opponentSpread: SpreadWithMaximizedStats;
  moves: MoveID[];
  move: MoveID;
  options: DamageOption[];
  target: DamageOption;
  meets: (spread: RankedSpread) => boolean;
};

const ALL_MOVES = Object.keys(MOVES);

export const canBeShadow = (pokemon: Pokemon) =>
  MOVESETS[pokemon.id]?.hasShadow ?? false;

export const isFastMove = (move: MoveID) => move in FAST_MOVES;

export function getMoves({ pokemon, shadow }: Battler) {
  const { fastMoves = [], chargedMoves = [] } = MOVESETS[pokemon.id] ?? {};
  return fastMoves.length > 0
    ? [...fastMoves, ...chargedMoves].filter(
        (move) => !shadow || move !== 'RETURN',
      )
    : ALL_MOVES;
}

export function getSpreads(
  pokemon: Pokemon,
  maxCP: LeagueCPCap,
  maxLevel: LevelCapNumber,
  rankingMetric: RankableMetric = 'product',
  floor: IVFloor = pokemon.floor ?? 0,
) {
  return getRankedSpreads({
    pokemon,
    floor,
    maxCP,
    maxLevel,
    minLevel: 1,
    rankingMetric,
  });
}

export const DEFAULT_LEVEL_CAP: LevelCapNumber = 50;

export const RANK_1 = 'Rank 1';
const DEFAULT = 'Default';

const IV_PRESETS: { name: string; rankingMetric: RankableMetric }[] = [
  { name: RANK_1, rankingMetric: 'product' },
  { name: 'Max Defense', rankingMetric: 'def' },
  { name: 'Max Attack', rankingMetric: 'atk' },
];

export const IV_PRESET_NAMES = [DEFAULT, ...IV_PRESETS.map(({ name }) => name)];

function getPvPokeDefaultIVs(
  pokemon: Pokemon,
  shadow: boolean,
  maxCP: LeagueCPCap,
): PokemonIVs | null {
  const moveset = MOVESETS[pokemon.id];
  const byLeague = (shadow && moveset?.shadowDefaultIVs) || moveset?.defaultIVs;
  if (!byLeague) return null;

  const [atk, def, sta] = byLeague[`cp${maxCP}`] || [15, 15, 15];
  return { atk, def, sta };
}

function getPresetSpreads(
  pokemon: Pokemon,
  maxCP: LeagueCPCap,
  maxLevel: LevelCapNumber,
  metrics: RankableMetric[],
) {
  return getTopSpreads(
    { pokemon, floor: pokemon.floor ?? 0, maxCP, maxLevel, minLevel: 1 },
    metrics,
  );
}

export function getIVPresets(
  pokemon: Pokemon,
  shadow: boolean,
  maxCP: LeagueCPCap,
  maxLevel: LevelCapNumber,
) {
  const pvpokeDefault = getPvPokeDefaultIVs(pokemon, shadow, maxCP);
  const tops = getPresetSpreads(
    pokemon,
    maxCP,
    maxLevel,
    IV_PRESETS.map(({ rankingMetric }) => rankingMetric),
  );
  return [
    ...(pvpokeDefault ? [{ name: DEFAULT, ivs: pvpokeDefault }] : []),
    ...IV_PRESETS.map(({ name }, index) => ({ name, ivs: tops[index].ivs })),
  ];
}

const statCounts = new WeakMap<
  readonly RankedSpread[],
  Record<'atk' | 'def', Map<number, number>>
>();

function getStatCounts(spreads: readonly RankedSpread[]) {
  const cached = statCounts.get(spreads);
  if (cached) return cached;

  // Many IVs share the same attack or defense at a given level.
  const atk = new Map<number, number>();
  const def = new Map<number, number>();
  for (const { stats } of spreads) {
    atk.set(stats.atk.value, (atk.get(stats.atk.value) ?? 0) + 1);
    def.set(stats.def.value, (def.get(stats.def.value) ?? 0) + 1);
  }
  const counts = { atk, def };
  statCounts.set(spreads, counts);
  return counts;
}

export function evaluateCriterion(
  criterion: Criterion,
  me: Battler,
  spreads: readonly RankedSpread[],
  maxCP: LeagueCPCap,
): CriterionResult | null {
  const opponent = getPokemonByID(criterion.opponent);
  if (!opponent || spreads.length === 0) return null;

  const opponentShadow = criterion.shadow && canBeShadow(opponent);
  const opponentSpread = getMaximizedStats(
    opponent,
    criterion.ivs ?? getSpreads(opponent, maxCP, criterion.levelCap)[0].ivs,
    maxCP,
    criterion.levelCap,
  );

  if (criterion.chasing === 'priority') {
    const theirAttack = opponentSpread.stats.atk;
    const meets = (spread: RankedSpread) =>
      spread.stats.atk.value > theirAttack;
    let spreadCount = 0;
    getStatCounts(spreads).atk.forEach((count, attack) => {
      if (attack > theirAttack) spreadCount += count;
    });
    const target = {
      damage: 0,
      statNeeded: theirAttack,
      spreadCount,
    };

    return {
      opponent,
      opponentShadow,
      opponentSpread,
      moves: [],
      move: '',
      options: [target],
      target,
      meets,
    };
  }

  const { stages } = criterion;
  const attacking = criterion.chasing === 'attack';
  const attackBoost = getStageBoost(
    attacking ? stages.yourAttack : stages.theirAttack,
  );
  const defenseBoost = getStageBoost(
    attacking ? stages.theirDefense : stages.yourDefense,
  );
  if (criterion.chasing === 'survive') {
    const moves = getMoves({ pokemon: opponent, shadow: opponentShadow });
    const theirAttack =
      opponentSpread.stats.atk *
      (opponentShadow ? SHADOW_ATTACK : 1) *
      attackBoost;
    const myBoost = (me.shadow ? SHADOW_DEFENSE : 1) * defenseBoost;
    const hits = (criterion.hits ?? [])
      .filter(({ move }) => moves.includes(move))
      .map(({ move, count }) => ({
        move,
        count,
        power: getMovePower(MOVES[move], opponent.types, me.pokemon.types),
      }));
    const damageTaken = (spread: RankedSpread) =>
      hits.reduce(
        (total, { count, power }) =>
          total +
          count *
            getDamage(power, theirAttack, spread.stats.def.value * myBoost),
        criterion.shielded ?? 0,
      );
    const meets = (spread: RankedSpread) =>
      spread.stats.sta.value > damageTaken(spread);
    const taken = spreads.map(damageTaken);
    const target = {
      damage: Math.max(...taken),
      statNeeded: Math.min(...taken),
      spreadCount: spreads.filter(meets).length,
    };

    return {
      opponent,
      opponentShadow,
      opponentSpread,
      moves,
      move: hits[0]?.move ?? moves[0],
      options: [target],
      target,
      meets,
    };
  }

  const moves = getMoves(
    attacking ? me : { pokemon: opponent, shadow: opponentShadow },
  );
  const move = moves.includes(criterion.move) ? criterion.move : moves[0];
  const movePower = attacking
    ? getMovePower(MOVES[move], me.pokemon.types, opponent.types)
    : getMovePower(MOVES[move], opponent.types, me.pokemon.types);

  const theirStat = attacking
    ? opponentSpread.stats.def *
      (opponentShadow ? SHADOW_DEFENSE : 1) *
      defenseBoost
    : opponentSpread.stats.atk *
      (opponentShadow ? SHADOW_ATTACK : 1) *
      attackBoost;
  const myBoost = attacking
    ? (me.shadow ? SHADOW_ATTACK : 1) * attackBoost
    : (me.shadow ? SHADOW_DEFENSE : 1) * defenseBoost;

  const stat = attacking ? 'atk' : 'def';
  const damageFor = (value: number) =>
    attacking
      ? getDamage(movePower, value * myBoost, theirStat)
      : getDamage(movePower, theirStat, value * myBoost);
  const hits = (damage: number, target: number) =>
    attacking ? damage >= target : damage <= target;

  const damages = new Map<number, number>();
  getStatCounts(spreads)[stat].forEach((count, value) => {
    const damage = damageFor(value);
    damages.set(damage, (damages.get(damage) ?? 0) + count);
  });
  const reachable = Array.from(damages.keys()).sort((a, b) => a - b);
  const toOption = (damage: number): DamageOption => {
    let spreadCount = 0;
    damages.forEach((count, dealt) => {
      if (hits(dealt, damage)) spreadCount += count;
    });
    return {
      damage,
      statNeeded:
        (attacking
          ? getAttackNeeded(movePower, theirStat, damage)
          : getDefenseNeeded(movePower, theirStat, damage)) / myBoost,
      spreadCount,
    };
  };

  const best = attacking ? reachable[reachable.length - 1] : reachable[0];
  const target = toOption(criterion.damage ?? best);

  return {
    opponent,
    opponentShadow,
    opponentSpread,
    moves,
    move,
    options: reachable.map(toOption),
    target,
    meets: (spread) => hits(damageFor(spread.stats[stat].value), target.damage),
  };
}

export type MetaCup = { cup: string; name: string };
export const OPEN_CUP: MetaCup = { cup: 'all', name: 'Open' };
export type RankedOpponent = {
  pokemon: PokemonID;
  shadow: boolean;
  fastMoves: MoveID[];
};
export type Meta = { cups: MetaCup[]; opponents: RankedOpponent[] };

export const TARGET_BATCH = 100;

export function createTargetSearch(
  me: Battler,
  spreads: readonly RankedSpread[],
  maxCP: LeagueCPCap,
  levelCap: LevelCapNumber,
  ivPreset = RANK_1,
) {
  const cache = new Map<RankedOpponent, ReturnType<typeof findBreakpoints>>();
  return (opponents: RankedOpponent[], query: string, limit = TARGET_BATCH) => {
    const matches = query
      ? opponents.filter(({ pokemon, shadow }) => {
          const species = getPokemonByID(pokemon);
          if (!species) return false;
          const name = shadow ? `Shadow ${species.name}` : species.name;
          return (
            name.toLowerCase().includes(query) ||
            species.aliases?.some((alias) =>
              alias.toLowerCase().includes(query),
            )
          );
        })
      : opponents;
    return {
      found: matches.slice(0, limit).flatMap((entry) => {
        const cached = cache.get(entry);
        if (cached) return cached;
        const result = findBreakpoints(
          me,
          spreads,
          entry,
          maxCP,
          levelCap,
          ivPreset,
        );
        cache.set(entry, result);
        return result;
      }),
      remaining: Math.max(0, matches.length - limit),
    };
  };
}

export type Discovery = {
  criterion: Criterion;
  result: CriterionResult;
  steps: DamageOption[];
};

function findBreakpoints(
  me: Battler,
  spreads: readonly RankedSpread[],
  { pokemon, shadow, fastMoves }: RankedOpponent,
  maxCP: LeagueCPCap,
  levelCap: LevelCapNumber,
  ivPreset = RANK_1,
) {
  const myFastMoves = MOVESETS[me.pokemon.id]?.fastMoves ?? [];

  const opponent = getPokemonByID(pokemon);
  if (!opponent) return [];
  const defaults =
    ivPreset === DEFAULT && getPvPokeDefaultIVs(opponent, shadow, maxCP);
  const metric = IV_PRESETS.find(
    ({ name }) => name === ivPreset,
  )?.rankingMetric;
  const ivs =
    defaults ||
    getPresetSpreads(opponent, maxCP, levelCap, [metric ?? 'product'])[0].ivs;

  const target = {
    enabled: true,
    opponent: pokemon,
    shadow,
    ivs: ivPreset === RANK_1 ? null : ivs,
    levelCap,
    damage: null,
    stages: NO_STAGES,
  };
  const found = [
    ...myFastMoves.map((move) => ({
      ...target,
      chasing: 'attack' as const,
      move,
    })),
    ...fastMoves.map((move) => ({
      ...target,
      chasing: 'defense' as const,
      move,
    })),
    { ...target, chasing: 'priority' as const, move: '' },
  ].flatMap((criterion): Discovery[] => {
    const result = evaluateCriterion({ ...criterion, ivs }, me, spreads, maxCP);
    if (!result) return [];
    if (criterion.chasing === 'priority') {
      const { spreadCount } = result.target;
      return spreadCount > 0 && spreadCount < spreads.length
        ? [{ criterion, result, steps: [result.target] }]
        : [];
    }
    if (result.options.length < 2) return [];

    const steps =
      criterion.chasing === 'attack'
        ? result.options.slice(1)
        : result.options.slice(0, -1);
    return [{ criterion, result, steps }];
  });

  const level =
    found[0]?.result.opponentSpread.level ??
    getMaximizedStats(opponent, ivs, maxCP, levelCap).level;
  return [{ opponent, shadow, ivs, level, found }];
}

type SimSide = Battler & {
  ivs: PokemonIVs;
  level: number;
  move: MoveID | null;
  attackStage: number;
  defenseStage: number;
};

function getPvpokeMoves(pokemon: Pokemon, move: MoveID | null) {
  const [fast, ...charged] = MOVESETS[pokemon.id]?.recommendedMoves ?? [];
  if (!move) return [fast, charged[0], charged[1]];
  if (isFastMove(move)) return [move, charged[0], charged[1]];
  return [fast, move, charged.find((other) => other !== move)];
}

function toPvpokeSide({
  pokemon,
  shadow,
  ivs,
  level,
  attackStage,
  defenseStage,
}: SimSide) {
  const id = MOVESETS[pokemon.id]?.pvpokeId;
  if (!id) return null;

  return [
    shadow && canBeShadow(pokemon) ? `${id}_shadow` : id,
    level,
    ivs.atk,
    ivs.def,
    ivs.sta,
    4 + attackStage,
    4 + defenseStage,
    1,
    1,
  ].join('-');
}

export function getPvpokeBattleLink(
  maxCP: LeagueCPCap,
  me: SimSide,
  opponent: SimSide,
) {
  const p1 = toPvpokeSide(me);
  const p2 = toPvpokeSide(opponent);
  if (!p1 || !p2) return null;

  const toMoves = ({ pokemon, move }: SimSide) =>
    getPvpokeMoves(pokemon, move)
      .map((id) => id ?? 0)
      .join('-');
  const query = new URLSearchParams({ cp: String(maxCP), p1, p2, s: '11' });
  if (me.move) query.set('m1', toMoves(me));
  if (opponent.move) query.set('m2', toMoves(opponent));

  return `https://pvpoke.com/battle.php?${query.toString()}`;
}

export const getDefaultHits = (pokemon: Pokemon): Hit[] =>
  (MOVESETS[pokemon.id]?.recommendedMoves ?? []).map((move) => ({
    move,
    count: 1,
  }));

const PVPOKE_GROUP_SIZE = 100;

export function getPvpokeCustomGroup(
  me: Battler,
  spreads: readonly RankedSpread[],
  move: MoveID | null,
) {
  const { pvpokeId, recommendedMoves } = MOVESETS[me.pokemon.id] ?? {};
  if (!pvpokeId || !recommendedMoves?.length) return null;

  const start = [
    me.shadow ? `${pvpokeId}-shadow` : pvpokeId,
    ...getPvpokeMoves(me.pokemon, move).map((id) => id ?? 'none'),
  ];

  return spreads
    .slice(0, PVPOKE_GROUP_SIZE)
    .map(({ level, ivs }) =>
      [...start, level, ivs.atk, ivs.def, ivs.sta].join(','),
    )
    .join('\n');
}
