import { useMemo } from 'react';

import { LevelCapNumber } from '../../data/levelCap';
import { Pokemon } from '../../data/pokedex';

import { useLeague } from '../useLeague';
import { useCandidate, useCandidateIVs } from '../useCandidate';

import {
  createSpreadRanker,
  getRankedSpreads,
} from '../../lib/generateRankedSpreads';

function useRankingOptions(levelCapNumber: LevelCapNumber, species: Pokemon) {
  const { league } = useLeague();
  const { candidate } = useCandidate();

  return {
    pokemon: species,
    floor: candidate.floor,
    maxCP: league.cp,
    maxLevel: levelCapNumber,
    minLevel: candidate.minimumLevel,
    rankingMetric: candidate.rankingMetric,
  };
}

export function useRankedSpreadsAtLevelCap(
  levelCapNumber: LevelCapNumber,
  species: Pokemon,
) {
  return getRankedSpreads(useRankingOptions(levelCapNumber, species));
}

export function useCandidateSpreadAtLevelCap(
  levelCapNumber: LevelCapNumber,
  species: Pokemon,
) {
  const options = useRankingOptions(levelCapNumber, species);
  const { atk, def, sta } = useCandidateIVs();
  const { pokemon, floor, maxCP, maxLevel, minLevel, rankingMetric } = options;

  const rankSpread = useMemo(
    () =>
      createSpreadRanker({
        pokemon,
        floor,
        maxCP,
        maxLevel,
        minLevel,
        rankingMetric,
      }),
    [pokemon, floor, maxCP, maxLevel, minLevel, rankingMetric],
  );

  return useMemo(
    () => rankSpread({ atk, def, sta }),
    [rankSpread, atk, def, sta],
  );
}
