import { writeFileSync } from 'fs';

import { POKEDEX } from '../data/pokedex';

const PVPOKE_DATA =
  process.env.PVPOKE_DATA ??
  'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data';
const GAMEMASTER_URL = `${PVPOKE_DATA}/gamemaster.json`;
const RANKING_URLS = [1500, 2500, 10000].map(
  (cp) => `${PVPOKE_DATA}/rankings/all/overall/rankings-${cp}.json`,
);

const PURIFIED_MOVE = 'RETURN';

type Ranking = { speciesId: string; moveset: string[] }[];

type Gamemaster = {
  pokemon: {
    speciesId: string;
    dex: number;
    types: string[];
    baseStats: { atk: number; def: number; hp: number };
    fastMoves: string[];
    chargedMoves: string[];
    defaultIVs: { [league: string]: number[] };
  }[];
  moves: {
    moveId: string;
    name: string;
    type: string;
    power: number;
    energy: number;
    energyGain: number;
  }[];
};

const RENAMED: { [id: string]: string } = {
  tauros_paldean: 'tauros_combat',
  tauros_paldean_fire: 'tauros_blaze',
  tauros_paldean_water: 'tauros_aqua',
  zorua_hisui: 'zorua_hisuian',
  zoroark_hisui: 'zoroark_hisuian',
  'wo-chien': 'wo_chien',
  morpeko: 'morpeko_full_belly',
  oinkologne_male: 'oinkologne',
  tatsugiri: 'tatsugiri_curly',
  gimmighoul_chest: 'gimmighoul',
  gimmighoul_roaming: 'gimmighoul',
  zygarde_50: 'zygarde',
};

const sameTypes = (theirs: string[], ours: string[]) =>
  theirs
    .filter((type) => type !== 'none')
    .sort()
    .join() === [...ours].sort().join();

const withoutLevels = (defaultIVs: { [league: string]: number[] }) =>
  Object.fromEntries(
    Object.entries(defaultIVs).map(([league, [, ...ivs]]) => [league, ivs]),
  );

async function main() {
  const gamemaster = (await (await fetch(GAMEMASTER_URL)).json()) as Gamemaster;
  const species = new Map(gamemaster.pokemon.map((p) => [p.speciesId, p]));
  const isCharged = new Set(
    gamemaster.moves.filter((move) => move.energy > 0).map((m) => m.moveId),
  );

  const rankings = await Promise.all(
    RANKING_URLS.map(
      async (url) => (await (await fetch(url)).json()) as Ranking,
    ),
  );
  const recommended = new Map(
    rankings
      .flat()
      .reverse()
      .map(({ speciesId, moveset }) => [speciesId, moveset]),
  );

  const movesets = POKEDEX.map((pokemon) => {
    const match =
      species.get(pokemon.id) ??
      species.get(RENAMED[pokemon.id]) ??
      species.get(pokemon.id.replace(/_/g, ''));
    const source = match ?? species.get(pokemon.id.replace(/_mega.*$/, ''));
    const sameStats =
      match?.baseStats.atk === pokemon.stats.atk &&
      match.baseStats.def === pokemon.stats.def &&
      match.baseStats.hp === pokemon.stats.sta;
    const pvpokeId = match && sameStats ? match.speciesId : null;
    const shadow = pvpokeId ? species.get(`${pvpokeId}_shadow`) : undefined;
    const hasShadow = shadow !== undefined;
    const defaultIVs =
      pvpokeId && match ? withoutLevels(match.defaultIVs) : null;
    const shadowDefaultIVs = shadow && withoutLevels(shadow.defaultIVs);

    return [
      pokemon.id,
      {
        pvpokeId,
        hasShadow,
        defaultIVs,
        shadowDefaultIVs:
          JSON.stringify(shadowDefaultIVs) === JSON.stringify(defaultIVs)
            ? undefined
            : shadowDefaultIVs,
        fastMoves: source?.fastMoves ?? [],
        chargedMoves: [
          ...(source?.chargedMoves ?? []).filter((id) => isCharged.has(id)),
          ...(hasShadow ? [PURIFIED_MOVE] : []),
        ],
        recommendedMoves: source
          ? recommended.get(source.speciesId) ?? [
              ...source.fastMoves.slice(0, 1),
              ...source.chargedMoves.slice(0, 2),
            ]
          : [],
      },
    ] as const;
  });

  const matched = new Set(movesets.map(([, { pvpokeId }]) => pvpokeId));
  const otherPvpokeIds = new Map<string, string[]>();
  for (const theirs of gamemaster.pokemon) {
    if (matched.has(theirs.speciesId) || theirs.speciesId.endsWith('_shadow')) {
      continue;
    }
    const ours = POKEDEX.find(
      (pokemon) =>
        pokemon.dexNumber === theirs.dex &&
        pokemon.stats.atk === theirs.baseStats.atk &&
        pokemon.stats.def === theirs.baseStats.def &&
        pokemon.stats.sta === theirs.baseStats.hp &&
        sameTypes(theirs.types, pokemon.types) &&
        movesets.some(([id, { pvpokeId }]) => id === pokemon.id && pvpokeId),
    );
    if (ours) {
      otherPvpokeIds.set(ours.id, [
        ...(otherPvpokeIds.get(ours.id) ?? []),
        theirs.speciesId,
      ]);
    }
  }

  const used = new Set(
    movesets.flatMap(([, { fastMoves, chargedMoves }]) => [
      ...fastMoves,
      ...chargedMoves,
    ]),
  );
  const movesWhere = (
    isWanted: (move: Gamemaster['moves'][number]) => boolean,
  ) =>
    Object.fromEntries(
      gamemaster.moves
        .filter((move) => isWanted(move) && used.has(move.moveId))
        .map(({ moveId, name, type, power }) => [
          moveId,
          { name, type, power },
        ]),
    );
  const fastMoves = movesWhere((move) => move.energyGain > 0);
  const chargedMoves = movesWhere((move) => isCharged.has(move.moveId));

  writeFileSync(
    'data/moves.ts',
    `// Written by \`bun run generate:moves\` from pvpoke's gamemaster. Don't edit by hand.
import type { IV } from './iv';
import type { PokemonID, PokemonType } from './pokedex';

export type MoveID = string;

export type Move = { name: string; type: PokemonType; power: number };

export type DefaultIVs = { [league: string]: IV[] };

export type Moveset = {
  pvpokeId: string | null;
  otherPvpokeIds?: string[];
  hasShadow: boolean;
  defaultIVs: DefaultIVs | null;
  shadowDefaultIVs?: DefaultIVs;
  fastMoves: MoveID[];
  chargedMoves: MoveID[];
  recommendedMoves: string[];
};

export const FAST_MOVES: { [id: MoveID]: Move } = ${JSON.stringify(fastMoves)};

export const CHARGED_MOVES: { [id: MoveID]: Move } = ${JSON.stringify(
      chargedMoves,
    )};

export const MOVES = { ...FAST_MOVES, ...CHARGED_MOVES };

export const MOVESETS: { [id: PokemonID]: Moveset } = ${JSON.stringify(
      Object.fromEntries(
        movesets.map(([id, moveset]) => [
          id,
          { ...moveset, otherPvpokeIds: otherPvpokeIds.get(id) },
        ]),
      ),
    )};
`,
  );
}

void main();
