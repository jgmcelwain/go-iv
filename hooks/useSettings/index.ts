import { createContext, useContext } from 'react';

import type { Settings } from './defaults';
import { Dispatch } from './settingsReducer';

export { SettingsActionTypes } from './settingsReducer';

export const Context = createContext<{
  settings: Settings;
  dispatch: Dispatch;
} | null>(null);

export type { Settings } from './defaults';

export function useSettings() {
  const value = useContext(Context);

  if (value === null) {
    throw new Error(
      'useSettings must be called within the context of a SettingsProvider',
    );
  }

  return value;
}
