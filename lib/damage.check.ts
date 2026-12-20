import { deepStrictEqual, strictEqual } from 'assert';

import { getPokemonByID } from '../data/pokedex';
import {
  evaluateCriterion,
  createTargetSearch,
  getSpreads,
  getIVPresets,
  TARGET_BATCH,
  NO_STAGES,
} from './spreadCalc';
import { packLinkState, unpackLinkState } from './linkState';
import { MOVES } from '../data/moves';
import {
  getAttackNeeded,
  getDamage,
  getDefenseNeeded,
  getEffectiveness,
  getMovePower,
  getStageBoost,
} from './damage';

const close = (actual: number, expected: number) =>
  strictEqual(Math.abs(actual - expected) < 1e-6, true, `${actual}`);

close(getEffectiveness('fighting', ['water', 'fairy']), 0.625);
close(getEffectiveness('ground', ['flying', 'steel']), 0.390625 * 1.6);
close(getEffectiveness('ice', ['dragon', 'flying']), 2.56);

strictEqual(getStageBoost(0), 1);
strictEqual(getStageBoost(2), 1.5);
strictEqual(getStageBoost(-1), 0.8);

const counter = getMovePower(
  MOVES.COUNTER,
  ['fighting', 'psychic'],
  ['water', 'fairy'],
);
close(counter, 3.9);
strictEqual(getDamage(counter, 106, 130), 4);
strictEqual(getDamage(counter, 99.9, 130), 3);

for (const [attack, defense] of [
  [106, 130],
  [121.37, 98.4],
  [150.2, 201.9],
]) {
  const damage = getDamage(counter, attack, defense);

  const attackNeeded = getAttackNeeded(counter, defense, damage);
  strictEqual(attackNeeded <= attack, true);
  strictEqual(getDamage(counter, attackNeeded + 1e-9, defense), damage);
  strictEqual(getDamage(counter, attackNeeded - 1e-6, defense), damage - 1);

  const defenseNeeded = getDefenseNeeded(counter, attack, damage);
  strictEqual(defenseNeeded < defense, true);
  strictEqual(getDamage(counter, attack, defenseNeeded + 1e-6), damage);
  strictEqual(getDamage(counter, attack, defenseNeeded - 1e-6), damage + 1);
}

const pyukumukuSpecies = getPokemonByID('pyukumuku');
if (!pyukumukuSpecies) throw new Error('No Pyukumuku');
const pyukumuku = { pokemon: pyukumukuSpecies, shadow: false };
const pyukumukuSpreads = getSpreads(pyukumuku.pokemon, 1500, 50);
const ranking = [
  ...Array.from({ length: TARGET_BATCH }, () => ({
    pokemon: 'pyukumuku',
    shadow: false,
    fastMoves: [],
  })),
  { pokemon: 'corsola_galarian', shadow: false, fastMoves: ['ASTONISH'] },
];
const search = createTargetSearch(
  pyukumuku,
  pyukumukuSpreads.slice(0, 1),
  1500,
  50,
);
const first = search(ranking, '');
strictEqual(first.found.length, 100);
strictEqual(first.remaining, 1);
const expanded = search(ranking, '', TARGET_BATCH * 2);
strictEqual(expanded.found[100].opponent.id, 'corsola_galarian');
strictEqual(expanded.remaining, 0);

const matches = search(ranking, 'corsola');
strictEqual(matches.remaining, 0);
strictEqual(matches.found[0], expanded.found[100]);
deepStrictEqual(
  matches.found.map(({ opponent, found }) => [opponent.id, found.length]),
  [['corsola_galarian', 0]],
);

const corsola = expanded.found[100].opponent;
for (const { name, ivs } of getIVPresets(corsola, false, 1500, 50)) {
  const find = createTargetSearch(pyukumuku, pyukumukuSpreads, 1500, 50, name);
  deepStrictEqual(find(ranking, 'corsola').found[0].ivs, ivs);
}

const survive = evaluateCriterion(
  {
    enabled: true,
    opponent: 'corsola_galarian',
    shadow: false,
    ivs: { atk: 4, def: 15, sta: 14 },
    levelCap: 50,
    chasing: 'survive',
    move: '',
    damage: null,
    stages: NO_STAGES,
    hits: [
      { move: 'ASTONISH', count: 15 },
      { move: 'NIGHT_SHADE', count: 2 },
    ],
    shielded: 1,
  },
  pyukumuku,
  pyukumukuSpreads,
  1500,
);
if (!survive) throw new Error('No survive result');
strictEqual(survive.target.statNeeded, 132);
strictEqual(survive.target.damage, 134);
strictEqual(
  pyukumukuSpreads.filter(survive.meets).every((s) => s.stats.sta.value > 132),
  true,
);

const corsolaIVs = { atk: 0, def: 15, sta: 0 } as const;
const stages = {
  yourAttack: 1,
  yourDefense: -1,
  theirAttack: 2,
  theirDefense: -2,
};
const linkState = {
  pokemon: 'pyukumuku',
  shadow: true,
  cp: 1500,
  cap: 50,
  floor: 0,
  minimums: [{ enabled: false, stat: 'sta', atLeast: 130.5 }],
  criteria: [
    {
      enabled: false,
      opponent: 'corsola_galarian',
      shadow: false,
      ivs: corsolaIVs,
      levelCap: 50 as const,
      chasing: 'defense' as const,
      move: 'POWER_GEM',
      damage: 0,
      stages,
    },
    {
      enabled: true,
      opponent: 'corsola_galarian',
      shadow: false,
      ivs: corsolaIVs,
      levelCap: 50 as const,
      chasing: 'survive' as const,
      move: '',
      damage: null,
      stages,
      hits: [
        { move: 'ASTONISH', count: 15 },
        { move: 'NIGHT_SHADE', count: 0 },
      ],
      shielded: 1,
    },
    {
      enabled: true,
      opponent: 'wo-chien',
      shadow: true,
      ivs: null,
      levelCap: 51 as const,
      chasing: 'priority' as const,
      move: '',
      damage: null,
      stages: NO_STAGES,
    },
  ],
};
const [bulkpoint, survival, priority] = linkState.criteria;
const breakpoint = {
  ...bulkpoint,
  chasing: 'attack' as const,
  move: 'COUNTER',
  damage: 3,
};
for (const goal of [
  breakpoint,
  { ...bulkpoint, damage: 50 },
  survival,
  priority,
]) {
  const result = evaluateCriterion(goal, pyukumuku, pyukumukuSpreads, 1500);
  if (!result) throw new Error('Missing criterion result');
  for (const option of [...result.options, result.target]) {
    const selected = evaluateCriterion(
      { ...goal, damage: option.damage },
      pyukumuku,
      pyukumukuSpreads,
      1500,
    );
    if (!selected) throw new Error('Missing damage option');
    strictEqual(
      option.spreadCount,
      pyukumukuSpreads.filter(selected.meets).length,
    );
  }
  const target = (changes: typeof stages) =>
    evaluateCriterion(
      { ...goal, stages: changes },
      pyukumuku,
      pyukumukuSpreads,
      1500,
    )?.target.statNeeded;
  const base = target(NO_STAGES);
  strictEqual(typeof base, 'number');
  const outgoing = goal.chasing === 'attack';
  const incoming = goal.chasing === 'defense' || goal.chasing === 'survive';
  strictEqual(target({ ...NO_STAGES, yourAttack: 1 }) !== base, outgoing);
  strictEqual(target({ ...NO_STAGES, theirDefense: 1 }) !== base, outgoing);
  strictEqual(target({ ...NO_STAGES, yourDefense: 1 }) !== base, incoming);
  strictEqual(target({ ...NO_STAGES, theirAttack: 1 }) !== base, incoming);
}
const packed = packLinkState(linkState);
strictEqual(/^[\w-]+$/.test(packed), true);
strictEqual(packed.length < 200, true, `${packed.length}`);
deepStrictEqual(JSON.parse(JSON.stringify(unpackLinkState(packed))), {
  ...linkState,
  criteria: [
    {
      enabled: false,
      opponent: 'corsola_galarian',
      shadow: false,
      ivs: corsolaIVs,
      chasing: 'defense',
      move: 'POWER_GEM',
      damage: 0,
      stages,
    },
    {
      enabled: true,
      opponent: 'corsola_galarian',
      shadow: false,
      ivs: corsolaIVs,
      chasing: 'survive',
      stages,
      hits: linkState.criteria[1].hits,
      shielded: 1,
    },
    {
      enabled: true,
      opponent: 'wo-chien',
      shadow: true,
      ivs: null,
      levelCap: 51,
      chasing: 'priority',
      move: '',
      stages: NO_STAGES,
    },
  ],
});
deepStrictEqual(unpackLinkState(JSON.stringify(linkState)), linkState);

// eslint-disable-next-line no-console
console.log('Damage checks passed');
