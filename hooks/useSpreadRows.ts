import { useMemo, useState } from 'react';
import type { IV } from '../data/iv';
import type { LeagueCPCap } from '../data/league';
import { findSpread, type RankedSpread } from '../lib/generateRankedSpreads';
import { ivsKey } from '../lib/megaLeagueSpreads';
import {
  getPvpokeBattleLink,
  type Battler,
  type Criterion,
  type CriterionResult,
} from '../lib/spreadCalc';
import {
  chasedStat,
  meetsMinimum,
  MINIMUM_STATS,
  toIVs,
  type MinimumStat,
  type Target,
} from './useSpreadCalc';

export const MAX_TABLE_ROWS = 100;
type TypedIVs = Record<MinimumStat['stat'], string>;
export const NO_IVS: TypedIVs = { atk: '', def: '', sta: '' };

export function getSimLink(
  cp: LeagueCPCap,
  me: Battler,
  spread: RankedSpread,
  criterion: Criterion,
  { opponent, opponentShadow, opponentSpread, move }: CriterionResult,
) {
  const attacking = criterion.chasing === 'attack';
  const { stages } = criterion;
  return getPvpokeBattleLink(
    cp,
    {
      ...me,
      ivs: spread.ivs,
      level: spread.level,
      move: attacking ? move : null,
      attackStage: stages.yourAttack,
      defenseStage: stages.yourDefense,
    },
    {
      pokemon: opponent,
      shadow: opponentShadow,
      ivs: opponentSpread.ivs,
      level: opponentSpread.level,
      move: attacking ? null : move,
      attackStage: stages.theirAttack,
      defenseStage: stages.theirDefense,
    },
  );
}

export function useSpreadRows({
  spreads,
  matching,
  active,
  minimums,
}: {
  spreads: readonly RankedSpread[];
  matching: readonly RankedSpread[];
  active: Target[];
  minimums: MinimumStat[];
}) {
  const [typedChecks, setTypedChecks] = useState<TypedIVs[]>([]);
  const [shownInFull, showInFull] = useState<readonly RankedSpread[] | null>(
    null,
  );
  const isCapped = matching.length > MAX_TABLE_ROWS && shownInFull !== matching;
  const listed = useMemo(
    () => (isCapped ? matching.slice(0, MAX_TABLE_ROWS) : matching),
    [matching, isCapped],
  );
  const reached = (spread: RankedSpread, stat: MinimumStat['stat']) => {
    const outcomes = [
      ...active
        .filter(({ criterion }) => chasedStat(criterion.chasing) === stat)
        .map(({ result }) => result.meets(spread)),
      ...minimums
        .filter((minimum) => minimum.enabled && minimum.stat === stat)
        .map((minimum) => meetsMinimum(minimum)(spread)),
    ];
    return outcomes.length > 0 ? outcomes.every(Boolean) : undefined;
  };
  const checks = typedChecks.map((typed) => {
    const [atk, def, sta] = MINIMUM_STATS.map(({ key }) =>
      typed[key].trim() === '' ? undefined : (Number(typed[key]) as IV),
    );
    const ivs = toIVs({ atk, def, sta });
    const spread = ivs ? findSpread(spreads, ivs) : undefined;
    return {
      typed,
      ivs: ivs && ivsKey(ivs),
      spread,
      reached: spread && {
        atk: reached(spread, 'atk'),
        def: reached(spread, 'def'),
        sta: reached(spread, 'sta'),
      },
    };
  });
  const hiddenFromList: RankedSpread[] = [];
  for (const { spread } of checks) {
    if (spread && listed.includes(spread) && !hiddenFromList.includes(spread)) {
      hiddenFromList.push(spread);
    }
  }
  return {
    checks: checks.every(({ ivs }) => ivs)
      ? [
          ...checks,
          { typed: NO_IVS, ivs: null, spread: undefined, reached: undefined },
        ]
      : checks,
    setCheck: (index: number, changes: Partial<TypedIVs> | null) =>
      setTypedChecks([
        ...typedChecks.slice(0, index),
        ...(changes ? [{ ...(typedChecks[index] ?? NO_IVS), ...changes }] : []),
        ...typedChecks.slice(index + 1),
      ]),
    isCapped,
    listed,
    hiddenFromList,
    showAllSpreads: () => showInFull(matching),
  };
}
