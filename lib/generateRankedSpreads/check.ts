import { deepStrictEqual } from 'assert';

import { LEVEL_CAPS } from '../../data/levelCap';
import { POKEDEX, getPokemonByID } from '../../data/pokedex';
import { RANKABLE_METRICS } from '../../data/stat';
import {
  createCandidateRankers,
  generateRankedSpreads,
  getTopSpreads,
  findSpread,
} from '.';
import { formatProduct, getSCP } from '../../utils/formatProduct';
import { formatValue } from '../../utils/formatValue';
import { getCP } from './getCP';
import { getLevel } from './getLevel';
import { getBattleOnlyFormStats } from './getMaximizedStats';
import { MEGA_POKEMON, getMegaLeagueSpreads } from '../megaLeagueSpreads';

const MINIOR = 'minior_meteor';
const AEGISLASH = 'aegislash_blade';
for (const seen of [
  {
    form: MINIOR,
    ivs: [2, 12, 14],
    level: 24.5,
    maxCP: 1500,
    cp: 1499,
    hp: 111,
  },
  { form: MINIOR, ivs: [10, 6, 10], level: 24.5, maxCP: 1500, cp: 1493 },
  { form: MINIOR, ivs: [8, 6, 5], level: 25, maxCP: 1500, cp: 1492 },
  { form: MINIOR, ivs: [3, 14, 14], level: 24, maxCP: 1500, cp: 1492 },
  { form: MINIOR, ivs: [7, 13, 13], level: 24, maxCP: 1500, cp: 1496 },
  { form: MINIOR, ivs: [1, 3, 13], level: 25.5, maxCP: 1500, cp: 1494 },
  { form: MINIOR, ivs: [8, 6, 4], level: 22, maxCP: 1500, cp: 1398 },
  { form: MINIOR, ivs: [5, 3, 3], level: 9, maxCP: 1500, cp: 685 },
  { form: MINIOR, ivs: [11, 11, 4], level: 7, maxCP: 1500, cp: 531 },
  { form: MINIOR, ivs: [4, 7, 10], level: 6, maxCP: 1500, cp: 468 },
  // Seen as 1502 and 1508 before the game stopped Meteor going over the cap.
  { form: MINIOR, ivs: [12, 1, 7], level: 25, maxCP: 1500, cp: 1493 },
  { form: MINIOR, ivs: [12, 14, 12], level: 23.5, maxCP: 1500, cp: 1499 },
  { form: MINIOR, ivs: [11, 6, 9], level: 35, maxCP: 2500, cp: 1692 },
  { form: MINIOR, ivs: [14, 15, 9], level: 34, maxCP: 2500, cp: 1802 },
  { form: MINIOR, ivs: [6, 12, 15], level: 31, maxCP: 2500, cp: 1592 },
  { form: MINIOR, ivs: [4, 5, 10], level: 31, maxCP: 2500, cp: 1193 },
  { form: MINIOR, ivs: [11, 10, 14], level: 30, maxCP: 2500, cp: 1625 },
  { form: MINIOR, ivs: [7, 12, 11], level: 30, maxCP: 2500, cp: 1549 },
  { form: MINIOR, ivs: [3, 3, 1], level: 29, maxCP: 2500, cp: 1098 },
  { form: MINIOR, ivs: [10, 13, 11], level: 27, maxCP: 2500, cp: 1524 },
  { form: MINIOR, ivs: [10, 13, 9], level: 27, maxCP: 2500, cp: 1505 },
  { form: MINIOR, ivs: [4, 9, 8], level: 26, maxCP: 2500, cp: 1334 },
  { form: MINIOR, ivs: [7, 13, 13], level: 24, maxCP: 10000, cp: 1002 },
  { form: MINIOR, ivs: [10, 6, 10], level: 24.5, maxCP: 10000, cp: 1021 },
  { form: AEGISLASH, ivs: [15, 15, 15], level: 20, maxCP: 1500, cp: 812 },
  { form: AEGISLASH, ivs: [15, 15, 15], level: 20, maxCP: 2500, cp: 742 },
  { form: AEGISLASH, ivs: [15, 15, 15], level: 20, maxCP: 10000, cp: 1448 },
] as const) {
  const form = getPokemonByID(seen.form);
  const storedForm =
    form?.battleOnlyFormOf && getPokemonByID(form.battleOnlyFormOf);
  if (!form || !storedForm) throw new Error(`Missing ${seen.form} forms`);
  const [atk, def, sta] = seen.ivs;
  const spread = getBattleOnlyFormStats(
    form,
    storedForm,
    { atk, def, sta },
    seen.level,
    seen.maxCP,
  );
  deepStrictEqual(spread.cp, seen.cp);
  if ('hp' in seen) deepStrictEqual(spread.stats.sta, seen.hp);
}

deepStrictEqual(
  LEVEL_CAPS.map(({ level }) => level),
  [50, 51],
);
const azumarill = getPokemonByID('azumarill');
if (!azumarill) throw new Error('Missing Azumarill');
const master = {
  pokemon: azumarill,
  floor: 0,
  maxCP: 10000,
  minLevel: 1,
  rankingMetric: 'product',
} as const;
const perfect = { atk: 15, def: 15, sta: 15 } as const;
const smart = createCandidateRankers(master, 'smart');
deepStrictEqual(smart[50](perfect)?.rank, 1);
deepStrictEqual(smart[51]?.(perfect)?.rank, 1);
const off = createCandidateRankers(master, 'off');
deepStrictEqual(off[50](perfect)?.rank, 1);
deepStrictEqual(off[51], undefined);

const attack = { ...master, rankingMetric: 'atk' } as const;
deepStrictEqual(createCandidateRankers(attack, 'smart')[51], undefined);
deepStrictEqual(createCandidateRankers(attack, 'on')[51]?.(perfect)?.level, 51);
deepStrictEqual(
  createCandidateRankers({ ...attack, minLevel: 51 }, 'smart')[51]?.(perfect)
    ?.rank,
  1,
);
deepStrictEqual(
  createCandidateRankers({ ...master, maxCP: 500 }, 'smart')[51],
  undefined,
);

// Published SCP for a level 46.5 Azumarill with 0/14/11 IVs is 1813.
const published = findSpread(
  generateRankedSpreads({ ...master, maxCP: 1500, maxLevel: 50 }),
  { atk: 0, def: 14, sta: 11 },
);
deepStrictEqual(published?.level, 46.5);
deepStrictEqual(getSCP(published?.product.value ?? 0), 1813);
deepStrictEqual(formatProduct(2451821.34, false), formatValue(2451.82, 2));

const percent = { style: 'percent' } as const;
deepStrictEqual(formatValue(1, 2, percent), '100%');
deepStrictEqual(formatValue(0.99996, 2, percent), '99.99%');
deepStrictEqual(formatValue(0.9999, 2, percent), '99.99%');
deepStrictEqual(formatValue(0.98, 2, percent), '98.00%');

let checked = 0;
for (const pokemon of POKEDEX.filter((_, i) => i % 50 === 0)) {
  for (const maxCP of [500, 1500, 2500, 10000] as const) {
    const options = {
      pokemon,
      floor: 1,
      maxCP,
      maxLevel: 51,
      minLevel: 10,
    } as const;
    const { atk, def, sta } = pokemon.stats;
    const level = getLevel(atk, def, sta, maxCP, 51);
    if (maxCP !== 10000) {
      deepStrictEqual(getCP(atk, def, sta, level) <= maxCP, true);
      if (level < 51)
        deepStrictEqual(getCP(atk, def, sta, level + 0.5) > maxCP, true);
    }
    const tops = getTopSpreads(
      options,
      RANKABLE_METRICS.map(({ key }) => key),
    );
    for (let index = 0; index < RANKABLE_METRICS.length; index++) {
      const rankingMetric = RANKABLE_METRICS[index].key;
      const rankers = createCandidateRankers(
        { ...options, rankingMetric },
        'on',
      );
      const rankSpread = rankers[51];
      if (!rankSpread) throw new Error('Always on must include level 51');
      const spreads = generateRankedSpreads({ ...options, rankingMetric });
      deepStrictEqual(tops[index]?.ivs, spreads[0]?.ivs);
      for (let i = 0; i < spreads.length; i += 97) {
        deepStrictEqual(rankSpread(spreads[i].ivs), spreads[i]);
        checked++;
      }
      deepStrictEqual(rankSpread({ atk: 0, def: 0, sta: 0 }), undefined);
      deepStrictEqual(rankSpread(perfect), findSpread(spreads, perfect));
    }
  }
}

// eslint-disable-next-line no-console
console.log(`rankSpread matches generateRankedSpreads for ${checked} spreads`);

deepStrictEqual(
  [
    'venusaur_mega',
    'kyogre_primal',
    'groudon_primal',
    'meganium',
    'yanmega',
  ].map((id) => MEGA_POKEMON.some((pokemon) => pokemon.id === id)),
  [true, true, true, false, false],
);

const megaVenusaur = getPokemonByID('venusaur_mega');
if (!megaVenusaur) throw new Error('Missing Mega Venusaur');
const megaSpreads = getMegaLeagueSpreads(megaVenusaur, 50, 'product');
deepStrictEqual(megaSpreads.length, 4096);
deepStrictEqual(megaSpreads[0].rank, 1);
megaSpreads.forEach((spread, i) => {
  deepStrictEqual(spread.great.ivs, spread.ultra.ivs);
  if (spread.great.cp > 1500 || spread.ultra.cp > 2500) {
    throw new Error('Mega spread is over its league cap');
  }
  if (i > 0 && spread.averagePercent > megaSpreads[i - 1].averagePercent) {
    throw new Error('Mega spreads are not sorted by average percent');
  }
});
