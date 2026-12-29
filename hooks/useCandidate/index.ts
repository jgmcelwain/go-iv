import { createContext, useContext } from 'react';
import type { Candidate } from './getInitialCandidate';
import { Dispatch } from './candidateReducer';

export { CandidateActionTypes } from './candidateReducer';
export {
  getCandidateOptions,
  getInitialCandidate,
} from './getInitialCandidate';

export type { Candidate, CachedCandidate } from './getInitialCandidate';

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
