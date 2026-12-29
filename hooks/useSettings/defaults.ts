import { LeagueKey } from '../../data/league';
import { Level51Mode } from '../../data/levelCap';
import { OutputDataKey } from '../../data/outputData';

export type Settings = {
  leagues: { [key in LeagueKey]: boolean };
  leagueOrder: LeagueKey[];
  level51: Level51Mode;
  outputData: { [key in OutputDataKey]: boolean };
  showSCP: boolean;
  showSpeculative: boolean;
  allowImpossibleFloors: boolean;
  useLegacyIVDropdowns: boolean;
  invertIVDropdown: boolean;
  layout: 'grid' | 'list';
  mobileLayout: 'grid' | 'list';
};

export const defaultSettings: Settings = {
  leagues: { great: true, ultra: true, master: true, little: false },
  leagueOrder: ['great', 'ultra', 'master', 'little'],
  level51: 'smart',
  outputData: {
    level: true,
    rank: true,
    cp: true,
    xlCandy: true,
    stats: true,
    statProduct: true,
    bulkProduct: true,
    percent: true,
  },
  showSCP: false,
  showSpeculative: false,
  allowImpossibleFloors: true,
  useLegacyIVDropdowns: false,
  invertIVDropdown: false,
  layout: 'grid',
  mobileLayout: 'list',
};
