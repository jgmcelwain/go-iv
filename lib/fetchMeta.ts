import { LeagueCPCap } from '../data/league';
import { FAST_MOVES, MOVESETS } from '../data/moves';
import { getPokemonByID } from '../data/pokedex';
import { Meta, MetaCup, OPEN_CUP, RankedOpponent } from './spreadCalc';

const PVPOKE =
  'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data';

const OURS = new Map(
  Object.entries(MOVESETS).flatMap(([id, { pvpokeId, otherPvpokeIds = [] }]) =>
    pvpokeId
      ? [pvpokeId, ...otherPvpokeIds].map((theirs) => [theirs, id] as const)
      : [],
  ),
);

type Ranking = { speciesId: string; moveset: string[] }[];
type Format = {
  title: string;
  cup: string;
  cp: number;
  hideRankings?: boolean;
};

export async function fetchMeta(
  cp: LeagueCPCap,
  asked: string,
  base = PVPOKE,
): Promise<Meta | null> {
  const load = <T>(path: string) =>
    fetch(`${base}/${path}`)
      .then((response) =>
        response.ok ? (response.json() as Promise<T>) : null,
      )
      .catch(() => null);

  const formats = await load<Format[]>('gamemaster/formats.json');
  const cups: MetaCup[] = [
    OPEN_CUP,
    ...(formats ?? [])
      .filter(
        (format) =>
          format.cp === cp && !format.hideRankings && format.cup !== 'custom',
      )
      .map(({ cup, title }) => ({ cup, name: title })),
  ];

  const cup = cups.some((known) => known.cup === asked) ? asked : OPEN_CUP.cup;

  const ranking =
    formats &&
    (await load<Ranking>(`rankings/${cup}/overall/rankings-${cp}.json`));
  if (!ranking) {
    return null;
  }

  const opponents = new Map<string, RankedOpponent>();
  for (const { speciesId, moveset } of ranking) {
    const [fastMove] = moveset;
    const pokemon = getPokemonByID(
      OURS.get(speciesId.replace(/_shadow$/, '')) ?? '',
    );
    if (!pokemon || !(fastMove in FAST_MOVES)) continue;

    const shadow = speciesId.endsWith('_shadow');
    const key = `${pokemon.id} ${String(shadow)}`;
    const listed = opponents.get(key);
    if (listed) {
      if (!listed.fastMoves.includes(fastMove)) listed.fastMoves.push(fastMove);
    } else {
      opponents.set(key, {
        pokemon: pokemon.id,
        shadow,
        fastMoves: [fastMove],
      });
    }
  }

  return { cups, opponents: Array.from(opponents.values()) };
}
