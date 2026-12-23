import { createContext, useContext } from 'react';

import { LeagueKey } from '../../data/league';
import { Level51Mode } from '../../data/levelCap';
import { OutputDataKey } from '../../data/outputData';
import { Dispatch } from './settingsReducer';

export { Provider } from './Provider';
export { SettingsActionTypes } from './settingsReducer';
export { getInitialSettings } from './getInitialSettings';

export const Context = createContext<{
  settings: Settings;
  dispatch: Dispatch;
} | null>(null);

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

export function useSettings() {
  const value = useContext(Context);

  if (value === null) {
    throw new Error(
      'useSettings must be called within the context of a SettingsProvider',
    );
  }

  return value;
}
