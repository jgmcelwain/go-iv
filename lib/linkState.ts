import { DEFAULT_LEVEL_CAP } from './spreadCalc';
import type { Chasing, Criterion } from './spreadCalc';

type LinkState = {
  pokemon: string;
  shadow: boolean;
  cp: number;
  cap: number;
  floor: number;
  minimums: { enabled: boolean; stat: string; atLeast: number }[];
  criteria: Criterion[];
};

const KINDS: { [letter: string]: Chasing } = {
  a: 'attack',
  d: 'defense',
  p: 'priority',
  s: 'survive',
};

const writeName = (name: string, shadow: boolean) =>
  `${name}${shadow ? '!' : ''}`;

const writeOpponent = ({
  opponent,
  shadow,
  ivs,
  levelCap,
  stages,
}: Criterion) =>
  [
    writeName(opponent, shadow),
    ivs ? `${ivs.atk}-${ivs.def}-${ivs.sta}` : '',
    levelCap === DEFAULT_LEVEL_CAP ? '' : levelCap,
    stages.yourAttack || '',
    stages.yourDefense || '',
    stages.theirAttack || '',
    stages.theirDefense || '',
  ]
    .join(',')
    .replace(/,+$/, '');

const writeRequirement = (criterion: Criterion) =>
  [
    `${criterion.enabled ? '' : '-'}${criterion.chasing[0]}`,
    ...(criterion.chasing === 'survive'
      ? [
          (criterion.hits ?? [])
            .map(({ move, count }) => `${count}:${move}`)
            .join('+'),
          criterion.shielded || '',
        ]
      : [criterion.move, criterion.damage ?? '']),
  ]
    .join(',')
    .replace(/,+$/, '');

function writeText(state: LinkState) {
  const minimums = state.minimums.map(
    ({ enabled, stat, atLeast }) => `${enabled ? '' : '-'}${stat},${atLeast}`,
  );
  const opponents = state.criteria.map((criterion, index) => {
    const previous = state.criteria[index - 1];
    const sameOpponent =
      previous && writeOpponent(previous) === writeOpponent(criterion);
    return `${
      sameOpponent ? '' : `~${writeOpponent(criterion)}`
    }*${writeRequirement(criterion)}`;
  });
  return `${writeName(state.pokemon, state.shadow)},${state.cp},${state.cap},${
    state.floor
  }~${minimums.join('*')}${opponents.join('')}`;
}

const readName = (text = '') => ({
  name: text.replace('!', ''),
  shadow: text.endsWith('!'),
});

const readSwitch = (text = '') => ({
  enabled: !text.startsWith('-'),
  rest: text.replace('-', ''),
});

const readNumber = (text?: string) => (text ? Number(text) : undefined);

function readText(text: string) {
  const [head = '', minimums = '', ...opponents] = text.split('~');
  const [me, cp, cap, floor] = head.split(',');
  return {
    pokemon: readName(me).name,
    shadow: readName(me).shadow,
    cp: Number(cp),
    cap: Number(cap),
    floor: Number(floor),
    minimums: minimums.split('*').map((minimum) => {
      const [stat, atLeast] = minimum.split(',');
      const { enabled, rest } = readSwitch(stat);
      return { enabled, stat: rest, atLeast: Number(atLeast) };
    }),
    criteria: opponents.flatMap((section) => {
      const [who = '', ...requirements] = section.split('*');
      const [
        them,
        ivs,
        levelCap,
        yourAttack,
        yourDefense,
        theirAttack,
        theirDefense,
      ] = who.split(',');
      const stages = {
        yourAttack: Number(yourAttack || 0),
        yourDefense: Number(yourDefense || 0),
        theirAttack: Number(theirAttack || 0),
        theirDefense: Number(theirDefense || 0),
      };
      const [atk, def, sta] = (ivs ?? '').split('-').map(Number);
      return requirements.map((requirement) => {
        const [kind, what = '', amount, attackStage, defenseStage] =
          requirement.split(',');
        const { enabled, rest } = readSwitch(kind);
        const chasing = KINDS[rest];
        return {
          enabled,
          opponent: readName(them).name,
          shadow: readName(them).shadow,
          ivs: ivs ? { atk, def, sta } : null,
          levelCap: readNumber(levelCap),
          chasing,
          ...(attackStage || defenseStage
            ? {
                attackStage: readNumber(attackStage),
                defenseStage: readNumber(defenseStage),
              }
            : { stages }),
          ...(chasing === 'survive'
            ? {
                hits: what
                  .split('+')
                  .filter(Boolean)
                  .map((hit) => {
                    const [count, move] = hit.split(':');
                    return { move, count: Number(count) };
                  }),
                shielded: readNumber(amount),
              }
            : { move: what, damage: readNumber(amount) }),
        };
      });
    }),
  };
}

export function packLinkState(state: LinkState) {
  const bytes = new TextEncoder().encode(writeText(state));
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

export function unpackLinkState(text: string): unknown {
  if (text.startsWith('{')) return JSON.parse(text);
  const letters = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0));
  return readText(new TextDecoder().decode(bytes));
}
