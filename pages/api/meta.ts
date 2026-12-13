import { NextApiRequest, NextApiResponse } from 'next';

import { LEAGUES } from '../../data/league';
import { FAST_MOVES, MOVESETS } from '../../data/moves';
import { getPokemonByID } from '../../data/pokedex';
import { Meta, MetaCup, OPEN_CUP, RankedOpponent } from '../../lib/spreadCalc';

const PVPOKE =
  process.env.PVPOKE_DATA ??
  'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data';
const META_SIZE = 100;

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

const load = <T>(path: string) =>
  fetch(`${PVPOKE}/${path}`)
    .then((response) => (response.ok ? (response.json() as Promise<T>) : null))
    .catch(() => null);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const cp = LEAGUES.find((league) => String(league.cp) === req.query.cp)?.cp;
  if (!cp) {
    return res.status(400).json({ error: 'Unknown league' });
  }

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

  const asked = String(req.query.cup ?? OPEN_CUP.cup);
  const cup = cups.some((known) => known.cup === asked) ? asked : OPEN_CUP.cup;

  const ranking =
    formats &&
    (await load<Ranking>(`rankings/${cup}/overall/rankings-${cp}.json`));
  if (!ranking) {
    return res.status(502).json({ error: "Couldn't load PvPoke's rankings" });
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
    } else if (opponents.size === META_SIZE) {
      break;
    } else {
      opponents.set(key, {
        pokemon: pokemon.id,
        shadow,
        fastMoves: [fastMove],
      });
    }
  }

  res.setHeader(
    'Cache-Control',
    'public, s-maxage=3600, stale-while-revalidate=86400',
  );
  const meta: Meta = { cups, opponents: Array.from(opponents.values()) };
  return res.status(200).json(meta);
}
