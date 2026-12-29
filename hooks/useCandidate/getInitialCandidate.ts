import {
  getPokemonSelection,
  PokemonID,
  PokemonSelection,
} from '../../data/pokedex';
import { IV, MAX_IV } from '../../data/iv';
import { IVFloor, MIN_IV_FLOOR, MAX_IV_FLOOR } from '../../data/ivFloor';

import { tidyNumericInput } from '../../utils/tidyNumericInput';

import { RankableMetric, RANKABLE_METRICS } from '../../data/stat';

export type Candidate = {
  species: PokemonSelection;
  ivs: { atk: IV; def: IV; sta: IV };
  floor: IVFloor;
  rankingMetric: RankableMetric;
  minimumLevel: number;
};

export type CachedCandidate = Omit<Candidate, 'species'> & {
  species: { id: PokemonID };
};

type DirtyIV = IV | number;
type DirtyIVFloor = IVFloor | number;
type DirtyRankableMetric = RankableMetric | string;
type DirtyMinimumLevel = number | string;
type Query = [
  PokemonID,
  DirtyIV,
  DirtyIV,
  DirtyIV,
  DirtyIVFloor,
  DirtyRankableMetric,
  DirtyMinimumLevel,
];

const CANDIDATE_DEFAULTS = {
  id: process.env.NEXT_PUBLIC_DEFAULT_POKEMON ?? 'azumarill',
  atk: parseInt(process.env.NEXT_PUBLIC_DEFAULT_ATK ?? '0'),
  def: parseInt(process.env.NEXT_PUBLIC_DEFAULT_DEF ?? '15'),
  sta: parseInt(process.env.NEXT_PUBLIC_DEFAULT_STA ?? '15'),
  floor: parseInt(process.env.NEXT_PUBLIC_DEFAULT_FLOOR ?? '0'),
  minimumLevel: parseInt(process.env.NEXT_PUBLIC_DEFAULT_MINIMUM_LEVEL ?? '1'),
  rankingMetric:
    RANKABLE_METRICS.find(
      ({ key }) => key === process.env.NEXT_PUBLIC_DEFAULT_RANKING_METRIC,
    )?.key ?? 'product',
};

function sanitizeCandidate(
  id: PokemonID | null = null,
  atk?: DirtyIV,
  def?: DirtyIV,
  sta?: DirtyIV,
  floor?: DirtyIVFloor,
  minimumLevel?: DirtyMinimumLevel,
  rankingMetric?: DirtyRankableMetric,
) {
  let species = id !== null ? getPokemonSelection(id) : null;
  if (species === null) {
    const defaultSpecies = getPokemonSelection(CANDIDATE_DEFAULTS.id);

    if (defaultSpecies === null) {
      throw new Error('No default species set.');
    } else {
      species = defaultSpecies;
    }
  }

  const options = getCandidateOptions(
    species,
    floor,
    minimumLevel,
    rankingMetric,
  );
  const ivs = {
    atk: tidyNumericInput<IV>(
      atk ?? CANDIDATE_DEFAULTS.atk,
      options.floor,
      MAX_IV,
    ),
    def: tidyNumericInput<IV>(
      def ?? CANDIDATE_DEFAULTS.def,
      options.floor,
      MAX_IV,
    ),
    sta: tidyNumericInput<IV>(
      sta ?? CANDIDATE_DEFAULTS.sta,
      options.floor,
      MAX_IV,
    ),
  };

  return { species, ivs, ...options };
}

export function getCandidateOptions(
  species: PokemonSelection,
  floor?: DirtyIVFloor,
  minimumLevel?: DirtyMinimumLevel,
  rankingMetric?: DirtyRankableMetric,
) {
  return {
    floor: tidyNumericInput<IVFloor>(
      floor ?? CANDIDATE_DEFAULTS.floor,
      species.defaultForm.floor ?? MIN_IV_FLOOR,
      MAX_IV_FLOOR,
    ),
    minimumLevel: isNaN(Number(minimumLevel))
      ? CANDIDATE_DEFAULTS.minimumLevel
      : Number(minimumLevel),
    rankingMetric:
      RANKABLE_METRICS.find(({ key }) => key === rankingMetric)?.key ??
      CANDIDATE_DEFAULTS.rankingMetric,
  };
}

export function getInitialCandidate(
  query: Record<string, string | string[] | undefined>,
  cachedCandidate: CachedCandidate | null,
): Candidate {
  if (query?.candidate) {
    const [
      id = CANDIDATE_DEFAULTS.id,
      atk = CANDIDATE_DEFAULTS.atk,
      def = CANDIDATE_DEFAULTS.def,
      sta = CANDIDATE_DEFAULTS.sta,
      floor = CANDIDATE_DEFAULTS.floor,
      rankingMetric = CANDIDATE_DEFAULTS.rankingMetric,
      minimumLevel = CANDIDATE_DEFAULTS.minimumLevel,
    ]: Query = query.candidate as Query;

    return sanitizeCandidate(
      id,
      atk,
      def,
      sta,
      floor,
      minimumLevel,
      rankingMetric,
    );
  } else if (cachedCandidate !== null) {
    return sanitizeCandidate(
      cachedCandidate.species.id,
      cachedCandidate.ivs.atk,
      cachedCandidate.ivs.def,
      cachedCandidate.ivs.sta,
      cachedCandidate.floor,
      cachedCandidate.minimumLevel,
      cachedCandidate.rankingMetric,
    );
  } else {
    return sanitizeCandidate(null);
  }
}
