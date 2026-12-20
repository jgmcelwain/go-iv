export type LevelCapNumber = 50 | 51;
export type Level51Mode = 'on' | 'smart' | 'off';

export type LevelCap = {
  level: LevelCapNumber;
  name: string;
  description: string;
};

export const LEVEL_CAPS: LevelCap[] = [
  { level: 50, name: 'Level 50', description: 'Candy XL' },
  {
    level: 51,
    name: 'Level 51',
    description: 'Candy XL + Best Buddy',
  },
];
