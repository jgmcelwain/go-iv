import { createContext, useContext } from 'react';

import { League } from '../../data/league';
import { useCollapsedState, useLeagueRankings } from './Provider';

export { Provider } from './Provider';

export const Context = createContext<
  | (ReturnType<typeof useLeagueRankings> & {
      league: League;
      collapsed: ReturnType<typeof useCollapsedState>;
    })
  | null
>(null);

export function useLeague() {
  const value = useContext(Context);

  if (value === null) {
    throw new Error(
      'useLeague must be called within the context of a LeagueProvider',
    );
  }

  return value;
}
