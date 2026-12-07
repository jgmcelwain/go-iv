import { Move } from '../data/moves';
import { PokemonType } from '../data/pokedex';

const BONUS = 1.2999999523162841796875;
const SAME_TYPE = 1.2000000476837158203125;
const SUPER_EFFECTIVE = 1.60000002384185791015625;
const RESISTED = 0.625;
const DOUBLE_RESISTED = 0.390625;
export const SHADOW_ATTACK = 1.2;
export const SHADOW_DEFENSE = 0.83333331;

type TypeMatchups = {
  weak: PokemonType[];
  resists: PokemonType[];
  immune: PokemonType[];
};

const MATCHUPS: { [type in PokemonType]: TypeMatchups } = {
  normal: { weak: ['fighting'], resists: [], immune: ['ghost'] },
  fighting: {
    weak: ['flying', 'psychic', 'fairy'],
    resists: ['rock', 'bug', 'dark'],
    immune: [],
  },
  flying: {
    weak: ['rock', 'electric', 'ice'],
    resists: ['fighting', 'bug', 'grass'],
    immune: ['ground'],
  },
  poison: {
    weak: ['ground', 'psychic'],
    resists: ['fighting', 'poison', 'bug', 'fairy', 'grass'],
    immune: [],
  },
  ground: {
    weak: ['water', 'grass', 'ice'],
    resists: ['poison', 'rock'],
    immune: ['electric'],
  },
  rock: {
    weak: ['fighting', 'ground', 'steel', 'water', 'grass'],
    resists: ['normal', 'flying', 'poison', 'fire'],
    immune: [],
  },
  bug: {
    weak: ['flying', 'rock', 'fire'],
    resists: ['fighting', 'ground', 'grass'],
    immune: [],
  },
  ghost: {
    weak: ['ghost', 'dark'],
    resists: ['poison', 'bug'],
    immune: ['normal', 'fighting'],
  },
  steel: {
    weak: ['fighting', 'ground', 'fire'],
    resists: [
      'normal',
      'flying',
      'rock',
      'bug',
      'steel',
      'grass',
      'psychic',
      'ice',
      'dragon',
      'fairy',
    ],
    immune: ['poison'],
  },
  fire: {
    weak: ['ground', 'rock', 'water'],
    resists: ['bug', 'steel', 'fire', 'grass', 'ice', 'fairy'],
    immune: [],
  },
  water: {
    weak: ['grass', 'electric'],
    resists: ['steel', 'fire', 'water', 'ice'],
    immune: [],
  },
  grass: {
    weak: ['flying', 'poison', 'bug', 'fire', 'ice'],
    resists: ['ground', 'water', 'grass', 'electric'],
    immune: [],
  },
  electric: {
    weak: ['ground'],
    resists: ['flying', 'steel', 'electric'],
    immune: [],
  },
  psychic: {
    weak: ['bug', 'ghost', 'dark'],
    resists: ['fighting', 'psychic'],
    immune: [],
  },
  ice: {
    weak: ['fighting', 'fire', 'steel', 'rock'],
    resists: ['ice'],
    immune: [],
  },
  dragon: {
    weak: ['dragon', 'ice', 'fairy'],
    resists: ['fire', 'water', 'grass', 'electric'],
    immune: [],
  },
  dark: {
    weak: ['fighting', 'fairy', 'bug'],
    resists: ['ghost', 'dark'],
    immune: ['psychic'],
  },
  fairy: {
    weak: ['poison', 'steel'],
    resists: ['fighting', 'bug', 'dark'],
    immune: ['dragon'],
  },
};

export function getEffectiveness(
  moveType: PokemonType,
  defenderTypes: PokemonType[],
) {
  return defenderTypes.reduce((effectiveness, type) => {
    const { weak, resists, immune } = MATCHUPS[type];
    if (weak.includes(moveType)) return effectiveness * SUPER_EFFECTIVE;
    if (resists.includes(moveType)) return effectiveness * RESISTED;
    if (immune.includes(moveType)) return effectiveness * DOUBLE_RESISTED;
    return effectiveness;
  }, 1);
}

export function getMovePower(
  move: Move,
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[],
) {
  return (
    0.5 *
    BONUS *
    move.power *
    (attackerTypes.includes(move.type) ? SAME_TYPE : 1) *
    getEffectiveness(move.type, defenderTypes)
  );
}

export const getStageBoost = (stage: number) =>
  stage >= 0 ? (4 + stage) / 4 : 4 / (4 - stage);

export const getDamage = (movePower: number, attack: number, defense: number) =>
  Math.floor((movePower * attack) / defense) + 1;

export const getAttackNeeded = (
  movePower: number,
  defense: number,
  damage: number,
) => (damage <= 1 ? 0 : ((damage - 1) * defense) / movePower);

export const getDefenseNeeded = (
  movePower: number,
  attack: number,
  damage: number,
) => (movePower * attack) / damage;
