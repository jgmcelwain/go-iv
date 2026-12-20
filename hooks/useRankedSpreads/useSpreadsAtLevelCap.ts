import { LevelCapNumber } from '../../data/levelCap';
import { Pokemon } from '../../data/pokedex';

import { useLeague } from '../useLeague';

import { getRankedSpreads } from '../../lib/generateRankedSpreads';

export function useRankedSpreadsAtLevelCap(
  levelCapNumber: LevelCapNumber,
  species: Pokemon,
) {
  const { rankingOptions } = useLeague();
  return getRankedSpreads({
    ...rankingOptions,
    pokemon: species,
    maxLevel: levelCapNumber,
  });
}
