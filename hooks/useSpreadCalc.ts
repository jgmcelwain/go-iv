import { useMemo, useState } from 'react';
import { IV, IV_RANGE } from '../data/iv';
import { IVFloor, IV_FLOORS } from '../data/ivFloor';
import { LEAGUES, LeagueCPCap } from '../data/league';
import { LEVEL_CAPS, LevelCapNumber } from '../data/levelCap';
import { MOVES } from '../data/moves';
import {
  Pokemon,
  PokemonID,
  PokemonIVs,
  getPokemonByID,
} from '../data/pokedex';

import {
  Battler,
  Chasing,
  Criterion,
  CriterionResult,
  DamageOption,
  Hit,
  canBeShadow,
  evaluateCriterion,
  DEFAULT_LEVEL_CAP,
  NO_STAGES,
  getMoves,
  getIVPresets,
  getPvpokeCustomGroup,
  getSpreads,
} from '../lib/spreadCalc';
import { packLinkState, unpackLinkState } from '../lib/linkState';
import { RankedSpread } from '../lib/generateRankedSpreads';
import { ivsKey } from '../lib/megaLeagueSpreads';
import { formatValue } from '../utils/formatValue';
export const CHASING: { key: Chasing; name: string }[] = [
  { key: 'attack', name: 'Breakpoint' },
  { key: 'defense', name: 'Bulkpoint' },
  { key: 'priority', name: 'CAP' },
  { key: 'survive', name: 'Survive' },
];

export const chasedStat = (chasing: Chasing): MinimumStat['stat'] =>
  chasing === 'survive' ? 'sta' : chasing === 'defense' ? 'def' : 'atk';

export const statChased = (chasing: Chasing) =>
  ({ atk: 'Attack', def: 'Defense', sta: 'HP' }[chasedStat(chasing)]);

export const MAX_SHIELDS = 2;

export type Share = { count: number; total: number };

export function formatShare(count: number, total: number) {
  const share = Math.round((100 * count) / total);
  if (share === 0 && count > 0) return '<1%';
  if (share === 100 && count < total) return '>99%';
  return `${share}%`;
}

export const exactShare = ({ count, total }: Share) =>
  `${count} of ${total} spreads`;

export const toCount = (value: unknown) =>
  Math.min(999, Math.max(0, Math.floor(Number(value)) || 0));

export const describeHits = ({ hits = [], shielded = 0 }: Criterion) =>
  [
    hits
      .filter(({ count }) => count > 0)
      .map(({ move, count }) => `${count} ${MOVES[move]?.name ?? move}`)
      .join(', '),
    ...(shielded > 0
      ? [`${shielded} ${shielded === 1 ? 'shield' : 'shields'}`]
      : []),
  ]
    .filter(Boolean)
    .join(' + ');

export type MinimumStat = {
  enabled: boolean;
  stat: 'atk' | 'def' | 'sta';
  atLeast: number;
};

export const MINIMUM_STATS: { key: MinimumStat['stat']; name: string }[] = [
  { key: 'atk', name: 'Attack' },
  { key: 'def', name: 'Defense' },
  { key: 'sta', name: 'HP' },
];

export const meetsMinimum =
  ({ stat, atLeast }: MinimumStat) =>
  (spread: RankedSpread) =>
    spread.stats[stat].value >= atLeast;

function toMinimum(value: Partial<MinimumStat> | null): MinimumStat[] {
  const stat = MINIMUM_STATS.find(({ key }) => key === value?.stat)?.key;
  const atLeast = Number(value?.atLeast);
  return stat && atLeast > 0
    ? [{ enabled: value?.enabled !== false, stat, atLeast }]
    : [];
}

type Choices = {
  pokemon: PokemonID;
  shadow: boolean;
  cp: LeagueCPCap;
  cap: LevelCapNumber;
  floor: IVFloor;
  minimums: MinimumStat[];
  criteria: Criterion[];
};

export const DEFAULT_CHOICES: Choices = {
  pokemon: 'cramorant',
  shadow: false,
  cp: 1500,
  cap: 50,
  floor: 0,
  minimums: [],
  criteria: [
    {
      enabled: true,
      opponent: 'clefable',
      shadow: false,
      ivs: null,
      levelCap: DEFAULT_LEVEL_CAP,
      chasing: 'attack',
      move: 'PECK',
      damage: null,
      stages: NO_STAGES,
    },
    {
      enabled: true,
      opponent: 'altaria',
      shadow: false,
      ivs: { atk: 4, def: 12, sta: 13 },
      levelCap: DEFAULT_LEVEL_CAP,
      chasing: 'defense',
      move: 'DRAGON_BREATH',
      damage: null,
      stages: NO_STAGES,
    },
  ],
};

export function toIVs(
  value: Partial<PokemonIVs> | null | undefined,
): PokemonIVs | null {
  const isIV = (iv: unknown): iv is IV => IV_RANGE.includes(iv as IV);
  const { atk, def, sta } = value ?? {};
  return isIV(atk) && isIV(def) && isIV(sta) ? { atk, def, sta } : null;
}

export const STAGES = [4, 3, 2, 1, 0, -1, -2, -3, -4];

const toStage = (value: unknown) =>
  STAGES.find((stage) => stage === value) ?? 0;

export const formatStage = (stage: number) =>
  stage > 0 ? `+${stage}` : stage < 0 ? `−${-stage}` : '0';

export const STAGE_ROWS = [
  { name: 'Attack', short: 'Atk', keys: ['yourAttack', 'theirAttack'] },
  { name: 'Defense', short: 'Def', keys: ['yourDefense', 'theirDefense'] },
] as const;

export function describeStages(stages: Criterion['stages']) {
  return ['You', 'Them']
    .flatMap((side, index) => {
      const changes = STAGE_ROWS.flatMap(({ short, keys }) => {
        const stage = stages[keys[index]];
        return stage ? [`${short} ${formatStage(stage)}`] : [];
      });
      return changes.length ? [`${side} ${changes.join(', ')}`] : [];
    })
    .join(' · ');
}

function toCriterion(
  value:
    | (Partial<Criterion> & { attackStage?: number; defenseStage?: number })
    | null,
): Criterion[] {
  if (!value || !getPokemonByID(String(value.opponent))) return [];
  const stages: Partial<Criterion['stages']> =
    value.stages ??
    (value.chasing === 'attack'
      ? { yourAttack: value.attackStage, theirDefense: value.defenseStage }
      : { theirAttack: value.attackStage, yourDefense: value.defenseStage });
  return [
    {
      enabled: value.enabled !== false,
      opponent: String(value.opponent),
      shadow: value.shadow === true,
      ivs: toIVs(value.ivs),
      levelCap:
        LEVEL_CAPS.find(({ level }) => level === value.levelCap)?.level ??
        DEFAULT_LEVEL_CAP,
      chasing:
        CHASING.find(({ key }) => key === value.chasing)?.key ?? 'attack',
      move: String(value.move ?? ''),
      damage: Number.isInteger(value.damage) ? Number(value.damage) : null,
      stages: {
        yourAttack: toStage(stages.yourAttack),
        yourDefense: toStage(stages.yourDefense),
        theirAttack: toStage(stages.theirAttack),
        theirDefense: toStage(stages.theirDefense),
      },
      ...(value.chasing === 'survive' && {
        hits: (Array.isArray(value.hits) ? value.hits : []).map(
          (hit: Partial<Hit> | null) => ({
            move: String(hit?.move),
            count: toCount(hit?.count),
          }),
        ),
        shielded: Math.min(MAX_SHIELDS, toCount(value.shielded)),
      }),
    },
  ];
}

function parseChoices(value: string | string[] | undefined): Choices {
  try {
    const saved = unpackLinkState(String(value)) as Partial<Choices>;
    return {
      pokemon: String(saved.pokemon),
      shadow: saved.shadow === true,
      cp: LEAGUES.find((league) => league.cp === saved.cp)?.cp ?? 1500,
      cap: LEVEL_CAPS.find((cap) => cap.level === saved.cap)?.level ?? 50,
      floor: IV_FLOORS.find(({ value }) => value === saved.floor)?.value ?? 0,
      minimums: Array.isArray(saved.minimums)
        ? saved.minimums.flatMap(toMinimum)
        : [],
      criteria: Array.isArray(saved.criteria)
        ? saved.criteria.flatMap(toCriterion)
        : [],
    };
  } catch {
    return DEFAULT_CHOICES;
  }
}

export type CalcSheet =
  | { kind: 'opponent'; indices: number[] | 'new' }
  | { kind: 'minimum'; index: number | 'new' }
  | { kind: 'explore' };

export type Props = {
  saved?: string | string[];
  replace: (value: string) => void;
};

export function useSpreadCalc({ saved, replace }: Props) {
  const choices = useMemo(() => parseChoices(saved), [saved]);
  const setChoices = (changes: Partial<Choices>) =>
    replace(packLinkState({ ...choices, ...changes }));

  const [shown, present] = useState<CalcSheet | null>(null);
  const editing = shown?.kind === 'opponent' ? shown.indices : null;
  const editingMinimum = shown?.kind === 'minimum' ? shown.index : null;
  const [showsAllSetup, showAllSetup] = useState(false);
  const [pointedAt, pointAt] = useState<string | null>(null);

  const pokemon =
    getPokemonByID(choices.pokemon) ??
    (getPokemonByID(DEFAULT_CHOICES.pokemon) as Pokemon);
  const me: Battler = useMemo(
    () => ({ pokemon, shadow: choices.shadow && canBeShadow(pokemon) }),
    [pokemon, choices.shadow],
  );
  const { cp, cap, criteria, minimums } = choices;
  const speciesFloor = pokemon.floor ?? 0;
  const floor = Math.max(choices.floor, speciesFloor) as IVFloor;

  const spreads = useMemo(
    () => getSpreads(pokemon, cp, cap, 'product', floor),
    [pokemon, cp, cap, floor],
  );
  const results = useMemo(
    () =>
      criteria.flatMap((criterion, index) => {
        const result = evaluateCriterion(criterion, me, spreads, cp);
        return result ? [{ index, criterion, result }] : [];
      }),
    [criteria, me, spreads, cp],
  );
  const active = useMemo(
    () => results.filter(({ criterion }) => criterion.enabled),
    [results],
  );
  const matching = useMemo(
    () =>
      spreads.filter(
        (spread) =>
          active.every(({ result }) => result.meets(spread)) &&
          minimums.every(
            (minimum) => !minimum.enabled || meetsMinimum(minimum)(spread),
          ),
      ),
    [spreads, active, minimums],
  );
  const changeSetup = (changes: Partial<Choices>) =>
    setChoices({
      ...changes,
      criteria: criteria.map((criterion) => ({ ...criterion, damage: null })),
    });
  const setCriteria = (next: Criterion[]) => setChoices({ criteria: next });
  const saveGroup = (indices: number[], next: Criterion[]) => {
    setCriteria(
      indices.length === 0
        ? [...criteria, ...next]
        : criteria.flatMap((criterion, index) =>
            index === indices[0]
              ? next
              : indices.includes(index)
              ? []
              : [criterion],
          ),
    );
    if (shown) present(null);
  };
  const setMinimum = (index: number, minimum: MinimumStat | null) => {
    setChoices({
      minimums: [
        ...minimums.slice(0, index),
        ...(minimum ? [minimum] : []),
        ...minimums.slice(index + 1),
      ],
    });
    if (shown) present(null);
  };
  const targets = [
    ...results.map(({ index, criterion, result }) => ({
      kind: 'criterion' as const,
      index,
      criterion,
      result,
      enabled: criterion.enabled,
      label: `${result.opponentShadow ? 'Shadow ' : ''}${
        result.opponent.name
      } (${describeRequirement(criterion, result).goal})`,
      stat: chasedStat(criterion.chasing),
      ranked: criterion.chasing !== 'survive',
      needed: result.target.statNeeded,
      limit: describeTarget(criterion.chasing, result.target, '').limit,
    })),
    ...minimums.map((minimum, index) => ({
      kind: 'minimum' as const,
      index,
      minimum,
      enabled: minimum.enabled,
      toggle: () =>
        setMinimum(index, { ...minimum, enabled: !minimum.enabled }),
      remove: () => setMinimum(index, null),
      share: {
        count: spreads.filter(meetsMinimum(minimum)).length,
        total: spreads.length,
      },
      label: 'your minimum',
      stat: minimum.stat,
      ranked: true,
      needed: minimum.atLeast,
      limit: `≥ ${minimum.atLeast}`,
    })),
  ];
  const tops = MINIMUM_STATS.map(({ key, name }) => ({
    key,
    name,
    top: targets
      .filter(({ stat, enabled, ranked }) => stat === key && enabled && ranked)
      .sort((a, b) => b.needed - a.needed)
      .find(Boolean),
  }));
  const coveredBy = ({
    stat,
    enabled,
    ranked,
    needed,
  }: (typeof targets)[number]) => {
    const forStat = tops.find(({ key }) => key === stat);
    return enabled && ranked && forStat?.top && needed < forStat.top.needed
      ? `Covered by ${forStat.top.label}: ${forStat.top.limit} ${forStat.name}`
      : undefined;
  };
  const requirements = targets.flatMap((target) =>
    target.kind === 'criterion' ? [target] : [],
  );
  const cardOf = ({ criterion, result }: Target) =>
    `${result.opponent.id} ${String(result.opponentShadow)} ${ivsKey(
      result.opponentSpread.ivs,
    )} ${criterion.levelCap} ${Object.values(criterion.stages).join(',')}`;
  const cardKeyOf = (target: (typeof targets)[number]) =>
    target.kind === 'criterion' ? cardOf(target) : `minimum ${target.index}`;
  const opponentCards = Array.from(new Set(requirements.map(cardOf)))
    .map((key) => {
      const inCard = requirements.filter(
        (requirement) => cardOf(requirement) === key,
      );
      const indices = inCard.map(({ index }) => index);
      const enabled = inCard.some((requirement) => requirement.enabled);
      const counted = inCard.filter(
        (requirement) => requirement.enabled === enabled,
      );
      const bounds = counted.filter(
        ({ criterion }) => criterion.chasing !== 'survive',
      );
      const reachingBounds =
        bounds.length > 0 &&
        inCard.some(({ criterion }) => criterion.chasing === 'survive')
          ? spreads.filter((spread) =>
              bounds.every(({ result }) => result.meets(spread)),
            )
          : null;

      return {
        key,
        indices,
        enabled,
        result: inCard[0].result,
        share: {
          count:
            counted.length === 1
              ? counted[0].result.target.spreadCount
              : spreads.filter((spread) =>
                  counted.every(({ result }) => result.meets(spread)),
                ).length,
          total: spreads.length,
        },
        requirements: inCard.map((requirement) => ({
          ...requirement,
          coveredBy: coveredBy(requirement),
          limit:
            requirement.criterion.chasing === 'survive' && reachingBounds
              ? describeTarget(
                  'survive',
                  (
                    evaluateCriterion(
                      requirement.criterion,
                      me,
                      reachingBounds,
                      cp,
                    ) ?? requirement.result
                  ).target,
                  '',
                ).limit
              : requirement.limit,
        })),
        toggle: () =>
          setCriteria(
            criteria.map((criterion, index) =>
              indices.includes(index)
                ? { ...criterion, enabled: !enabled }
                : criterion,
            ),
          ),
        remove: () => saveGroup(indices, []),
      };
    })
    .sort((a, b) => Number(b.enabled) - Number(a.enabled));
  const minimumCards = targets
    .flatMap((target) =>
      target.kind === 'minimum'
        ? [
            {
              ...target,
              key: cardKeyOf(target),
              name:
                MINIMUM_STATS.find(({ key }) => key === target.stat)?.name ??
                '',
              coveredBy: coveredBy(target),
            },
          ]
        : [],
    )
    .sort((a, b) => Number(b.enabled) - Number(a.enabled));

  const isSuggestion =
    (criterion: Criterion, ivs: PokemonIVs) =>
    ({ criterion: other, result }: Target) =>
      other.opponent === criterion.opponent &&
      ivsKey(result.opponentSpread.ivs) === ivsKey(ivs) &&
      other.levelCap === criterion.levelCap &&
      result.opponentShadow === criterion.shadow &&
      other.chasing === criterion.chasing &&
      result.move === criterion.move &&
      result.target.damage === criterion.damage &&
      !Object.values(other.stages).some(Boolean);

  return {
    shown,
    me,
    cp,
    cap,
    floor,
    floors: IV_FLOORS.filter(({ value }) => value >= speciesFloor),
    spreads,
    simTargets: opponentCards.flatMap(({ enabled, requirements }) =>
      enabled ? requirements.filter((one) => one.enabled).slice(0, 1) : [],
    ),
    matching,
    active,
    minimums,
    needs: tops.flatMap(({ name, top }) =>
      top ? [{ name, limit: top.limit, card: cardKeyOf(top) }] : [],
    ),
    pointedAt,
    pointAt,
    opponentCards,
    minimumCards,
    targetCount: [...opponentCards, ...minimumCards].filter(
      ({ enabled }) => enabled,
    ).length,
    editingMinimum:
      editingMinimum === null
        ? null
        : editingMinimum === 'new'
        ? {
            index: minimums.length,
            minimum: {
              enabled: true,
              stat: 'atk' as const,
              atLeast: Math.floor(spreads[0]?.stats.atk.value ?? 100),
            },
            isNew: true,
          }
        : { index: editingMinimum, minimum: minimums[editingMinimum] },
    editMinimum: (index: number | 'new') => present({ kind: 'minimum', index }),
    setMinimum,
    customGroup: getPvpokeCustomGroup(
      me,
      matching,
      active.find(({ criterion }) => criterion.chasing === 'attack')?.result
        .move ?? null,
    ),
    showsAllSetup,
    showAllSetup,
    changeSetup,
    editing:
      editing === null
        ? null
        : editing === 'new'
        ? {
            indices: [],
            criteria: [
              { ...DEFAULT_CHOICES.criteria[0], move: getMoves(me)[0] },
            ],
            isNew: true,
          }
        : {
            indices: editing,
            criteria: editing.flatMap((index) =>
              index < criteria.length ? [criteria[index]] : [],
            ),
          },
    edit: (indices: number[]) => present({ kind: 'opponent', indices }),
    addCriterion: () => present({ kind: 'opponent', indices: 'new' }),
    exploring: shown?.kind === 'explore',
    explore: () => present({ kind: 'explore' }),
    close: () => present(null),
    isTarget: (criterion: Criterion, ivs: PokemonIVs) =>
      results.some(isSuggestion(criterion, ivs)),
    addTarget: (criterion: Criterion) => setCriteria([...criteria, criterion]),
    removeTarget: (criterion: Criterion, ivs: PokemonIVs) => {
      const matched = results
        .filter(isSuggestion(criterion, ivs))
        .map(({ index }) => index);
      setCriteria(criteria.filter((_, index) => !matched.includes(index)));
    },
    saveGroup,
    removeGroup: (indices: number[]) => saveGroup(indices, []),
  };
}

export const formatStat = (value: number) => formatValue(value, 2);

export const describeBuild = ({
  ivs,
  level,
}: {
  ivs: PokemonIVs;
  level: number;
}) => `${ivsKey(ivs)} · Lv ${level}`;

export const spreadCount = (count: number) =>
  `${formatValue(count)} ${count === 1 ? 'spread' : 'spreads'}`;

export function describeTarget(
  chasing: Chasing,
  { damage, statNeeded }: DamageOption,
  moveName: string,
) {
  if (chasing === 'survive') {
    return {
      goal: `Survive ${moveName}`,
      short: 'Survive',
      limit: `≥ ${statNeeded + 1}${
        damage > statNeeded ? `–${damage + 1}` : ''
      }`,
    };
  }

  if (chasing === 'priority') {
    return {
      goal: 'Win charged attack priority',
      short: 'Win CAP',
      limit: `> ${formatStat(statNeeded)}`,
    };
  }

  return chasing === 'attack'
    ? {
        goal: `Deal ${damage}+ with ${moveName}`,
        short: `Deal ${damage}+`,
        limit: `≥ ${formatStat(statNeeded)}`,
      }
    : {
        goal: `Take ≤${damage} from ${moveName}`,
        short: `Take ≤${damage}`,
        limit: `> ${formatStat(statNeeded)}`,
      };
}

export const describeRequirement = (
  criterion: Criterion,
  result: CriterionResult,
) =>
  describeTarget(
    criterion.chasing,
    result.target,
    criterion.chasing === 'survive'
      ? describeHits(criterion)
      : MOVES[result.move]?.name ?? '',
  );

export type Target = {
  index: number;
  criterion: Criterion;
  result: CriterionResult;
};

export type Requirement = { criterion: Criterion; result: CriterionResult };

export function useOpponentDraft(
  initial: Criterion[],
  me: Battler,
  spreads: readonly RankedSpread[],
  cp: LeagueCPCap,
) {
  const [drafts, setDrafts] = useState(initial);
  const [open, setOpen] = useState(initial.length === 1 ? 0 : -1);
  const results = useMemo(
    () => drafts.map((draft) => evaluateCriterion(draft, me, spreads, cp)),
    [drafts, me, spreads, cp],
  );

  return {
    drafts,
    requirements: drafts.flatMap((criterion, index): Requirement[] => {
      const result = results[index];
      return result ? [{ criterion, result }] : [];
    }),
    open,
    setOpen,
    change: (index: number, changes: Partial<Criterion>) =>
      setDrafts(
        drafts.map((draft, at) =>
          at === index ? { ...draft, ...changes } : draft,
        ),
      ),
    changeAll: (toChanges: (draft: Criterion) => Partial<Criterion>) =>
      setDrafts(drafts.map((draft) => ({ ...draft, ...toChanges(draft) }))),
    add: (criterion: Criterion) => {
      setDrafts([...drafts, criterion]);
      setOpen(drafts.length);
    },
    remove: (index: number) => {
      setDrafts(drafts.filter((_, at) => at !== index));
      setOpen(drafts.length === 2 ? 0 : -1);
    },
  };
}

function useIVPresets(
  pokemon: Pokemon,
  shadow: boolean,
  cp: LeagueCPCap,
  cap: LevelCapNumber,
) {
  return useMemo(
    () => getIVPresets(pokemon, shadow, cp, cap),
    [pokemon, shadow, cp, cap],
  );
}

export function useOpponentSettings(
  requirements: Requirement[],
  cp: LeagueCPCap,
  onChangeAll: (fn: (draft: Criterion) => Partial<Criterion>) => void,
) {
  const [{ criterion: first, result: shared }] = requirements;
  const { opponent, opponentShadow, opponentSpread } = shared;
  const ivPresets = useIVPresets(opponent, opponentShadow, cp, first.levelCap);
  const presetInUse = ivPresets.find(
    (preset) => ivsKey(preset.ivs) === ivsKey(opponentSpread.ivs),
  );
  const stages = first.stages;
  const stageCount = Object.values(stages).filter(Boolean).length;

  const changeStages = (next: Criterion['stages']) =>
    onChangeAll((draft) => {
      const affected =
        draft.chasing === 'attack'
          ? next.yourAttack !== stages.yourAttack ||
            next.theirDefense !== stages.theirDefense
          : next.theirAttack !== stages.theirAttack ||
            next.yourDefense !== stages.yourDefense;
      return { stages: next, damage: affected ? null : draft.damage };
    });
  const changeLevelCap = (levelCap: LevelCapNumber) => {
    const samePreset =
      presetInUse &&
      getIVPresets(opponent, opponentShadow, cp, levelCap).find(
        ({ name }) => name === presetInUse.name,
      );
    onChangeAll(() => ({
      levelCap,
      ivs: first.ivs && samePreset ? samePreset.ivs : first.ivs,
      damage: null,
    }));
  };

  return {
    first,
    opponent,
    opponentShadow,
    opponentSpread,
    ivPresets,
    presetInUse,
    stages,
    stageCount,
    changeStages,
    changeLevelCap,
  };
}

export type Calculator = ReturnType<typeof useSpreadCalc>;
