import { createContext, useContext } from 'react';
import { PokemonID, PokemonSelection } from '../../data/pokedex';
import { IV } from '../../data/iv';
import { IVFloor } from '../../data/ivFloor';
import { RankableMetric } from '../../data/stat';
import { Dispatch } from './candidateReducer';

export { Provider } from './Provider';
export { CandidateActionTypes } from './candidateReducer';
export {
  getCandidateOptions,
  getInitialCandidate,
} from './getInitialCandidate';

export type Candidate = {
  species: PokemonSelection;
  ivs: { atk: IV; def: IV; sta: IV };
  floor: IVFloor;
  rankingMetric: RankableMetric;
  minimumLevel: number;
};

export type CachedCandidate = Omit<Candidate, 'species'> & {
  species: { id: PokemonID };
};

export const Context = createContext<{
  candidate: Omit<Candidate, 'ivs'>;
  dispatch: Dispatch;
} | null>(null);

export const IVContext = createContext<Candidate['ivs'] | null>(null);

export function useCandidateIVs() {
  const ivs = useContext(IVContext);
  if (!ivs) throw new Error('Missing candidate IVs');
  return ivs;
}

export function useCandidate() {
  const value = useContext(Context);

  if (value === null) {
    throw new Error(
      'useCandidate must be called within the context of a CandidateProvider',
    );
  }

  return value;
}
