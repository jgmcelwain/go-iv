import { useDeferredValue, useMemo } from 'react';
import { IV, MAX_IV } from '../data/iv';
import { PokemonID, PokemonIVs } from '../data/pokedex';
import { RANKABLE_METRICS, RankableMetric } from '../data/stat';
import { LevelCapNumber } from '../data/levelCap';
import { findSpread } from '../lib/generateRankedSpreads';
import {
  MEGA_POKEMON,
  getMegaLeagueSpreads,
  ivsKey,
} from '../lib/megaLeagueSpreads';
import { usePokedex } from './usePokedex';
import { useRankableMetrics } from './useRankableMetrics';
const DEFAULT_POKEMON_ID = 'clefable_mega';
const DEFAULT_IVS = '0-13-9';
const SORTS = ['combined', 'great', 'ultra'] as const;
export type Sort = (typeof SORTS)[number];
export const MEGA_LEAGUES = [
  { key: 'great', name: 'Great League' },
  { key: 'ultra', name: 'Ultra League' },
] as const;
const TOP_SPREAD_COUNT = 100;

function parseIVs(value: string, floor: number): PokemonIVs {
  const [atk, def, sta] = value.split('-').map((part) => {
    const iv = parseInt(part, 10);
    return (
      Number.isNaN(iv) ? MAX_IV : Math.min(Math.max(iv, floor), MAX_IV)
    ) as IV;
  });
  return { atk: atk ?? MAX_IV, def: def ?? MAX_IV, sta: sta ?? MAX_IV };
}

export type Choices = { [key: string]: string | undefined };
export const CP_MARGINS = [
  { value: null, name: 'Any CP' },
  { value: 10, name: 'Max −10' },
  { value: 5, name: 'Max −5' },
] as const;
type CPMargin = (typeof CP_MARGINS)[number]['value'];

export function initialMegaChoices(
  savedChoices: Choices,
  spread: string[] = [],
): Choices {
  const [id, atk, def, sta, metric] = spread;
  return {
    ...savedChoices,
    cap: savedChoices.cap === '51' ? '51' : '50',
    ...(id && { pokemon: id }),
    ...(atk && { ivs: [atk, def, sta].join('-') }),
    ...(metric && { metric }),
  };
}
export function useMegaControls(
  choices: Choices,
  save: (next: Choices) => void,
) {
  const pokedex = usePokedex();
  const metrics = useRankableMetrics();
  const param = (key: string) => choices[key];
  const setParam = (key: string) => (value: string | number | null) =>
    save({ ...choices, [key]: String(value) });

  const availablePokemon = useMemo(
    () => MEGA_POKEMON.filter((species) => pokedex.byId(species.id) !== null),
    [pokedex],
  );

  const byId = (id: string | undefined) =>
    availablePokemon.find((species) => species.id === id);
  const pokemon =
    byId(param('pokemon')) ??
    byId(DEFAULT_POKEMON_ID) ??
    availablePokemon[0] ??
    MEGA_POKEMON[0];

  const rankingMetric: RankableMetric =
    RANKABLE_METRICS.find((metric) => metric.key === param('metric'))?.key ??
    'product';
  const levelCap: LevelCapNumber = param('cap') === '51' ? 51 : 50;
  const sort: Sort = SORTS.find((key) => key === param('sort')) ?? 'combined';
  const ivFloor = pokemon.floor ?? 0;
  const ivs = parseIVs(param('ivs') ?? DEFAULT_IVS, ivFloor);

  const cpMargin: CPMargin =
    CP_MARGINS.find((margin) => String(margin.value) === param('margin'))
      ?.value ?? null;
  return {
    summary: `Ranked by ${
      metrics.find((metric) => metric.key === rankingMetric)?.name ?? ''
    }, Level Cap ${levelCap}${
      sort === 'combined'
        ? ''
        : `, sorted by ${sort === 'great' ? 'Great' : 'Ultra'} rank`
    }${cpMargin === null ? '' : `, within ${cpMargin} CP of max`}`,
    availablePokemon,
    pokemon,
    setPokemonId: setParam('pokemon') as (id: PokemonID) => void,
    metrics,
    rankingMetric,
    setSelectedMetric: setParam('metric') as (metric: RankableMetric) => void,
    levelCap,
    setLevelCap: setParam('cap') as (levelCap: LevelCapNumber) => void,
    sort,
    setSort: setParam('sort') as (sort: Sort) => void,
    ivFloor,
    ivs,
    setIVs: (next: PokemonIVs) => setParam('ivs')(ivsKey(next)),
    cpMargin,
    setCPMargin: setParam('margin') as (margin: CPMargin) => void,
  };
}

export function useMegaSpreads({
  pokemon,
  levelCap,
  rankingMetric,
  sort,
  ivs,
  cpMargin,
}: ReturnType<typeof useMegaControls>) {
  const rankedPokemon = useDeferredValue(pokemon);
  const spreads = useMemo(
    () => getMegaLeagueSpreads(rankedPokemon, levelCap, rankingMetric),
    [rankedPokemon, levelCap, rankingMetric],
  );
  const topSpreads = useMemo(() => {
    const shown =
      cpMargin === null
        ? spreads
        : MEGA_LEAGUES.reduce((kept, { key }) => {
            const highestCP = Math.max(...spreads.map((s) => s[key].cp));
            return kept.filter((s) => s[key].cp >= highestCP - cpMargin);
          }, spreads);
    return (
      sort === 'combined'
        ? shown
        : [...shown].sort(
            (a, b) => a[sort].rank - b[sort].rank || a.rank - b.rank,
          )
    ).slice(0, TOP_SPREAD_COUNT);
  }, [spreads, sort, cpMargin]);
  return { topSpreads, yourSpread: findSpread(spreads, ivs) };
}
