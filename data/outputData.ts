export type OutputDataKey =
  | 'level'
  | 'rank'
  | 'cp'
  | 'xlCandy'
  | 'stats'
  | 'statProduct'
  | 'bulkProduct'
  | 'percent';

export type OutputField = {
  key: OutputDataKey;
  name: string;
  description?: string;
};

export const OUTPUT_DATA: OutputField[] = [
  { key: 'rank', name: 'Rank' },
  { key: 'level', name: 'Level' },
  { key: 'cp', name: 'CP' },
  { key: 'xlCandy', name: 'XL Candy' },
  {
    key: 'statProduct',
    name: 'Stat Product',
    description: 'Attack × Defense × Stamina.',
  },
  {
    key: 'bulkProduct',
    name: 'Bulk Product',
    description: 'Defense × Stamina.',
  },
  {
    key: 'stats',
    name: 'Stats',
    description: 'Attack, Defense and Stamina.',
  },
  {
    key: 'percent',
    name: '% of Rank 1',
    description: 'Shown under each stat and the stat product.',
  },
];
