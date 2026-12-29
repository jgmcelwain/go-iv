import React, {
  useEffectEvent,
  useReducer,
  useEffect,
  useMemo,
  ReactNode,
} from 'react';

import { CachedCandidate, Candidate, Context, IVContext } from '.';

import { candidateReducer, type Dispatch } from './candidateReducer';
import { getInitialCandidate } from './getInitialCandidate';

type Props = {
  cachedCandidate: CachedCandidate | null;
  query?: Parameters<typeof getInitialCandidate>[0];
  saveDelay?: number;
  save: (candidate: Candidate) => void;
  children: ReactNode;
};

export function Provider({
  cachedCandidate,
  query = {},
  save,
  saveDelay = 500,
  children,
}: Props) {
  const [candidate, dispatch] = useReducer(candidateReducer, query, (query) =>
    getInitialCandidate(query, cachedCandidate),
  );

  const persist = useEffectEvent(save);
  useEffect(() => {
    if (!saveDelay) {
      persist(candidate);
      return;
    }
    const timeout = setTimeout(() => persist(candidate), saveDelay);
    return () => clearTimeout(timeout);
  }, [candidate, saveDelay]);
  return (
    <CandidateValues candidate={candidate} dispatch={dispatch}>
      {children}
    </CandidateValues>
  );
}

export function CandidateValues({
  candidate,
  dispatch,
  children,
}: {
  candidate: Candidate;
  dispatch: Dispatch;
  children: ReactNode;
}) {
  const { species, floor, rankingMetric, minimumLevel, ivs } = candidate;
  const setup = useMemo(
    () => ({
      candidate: { species, floor, rankingMetric, minimumLevel },
      dispatch,
    }),
    [species, floor, rankingMetric, minimumLevel, dispatch],
  );

  return (
    <Context.Provider value={setup}>
      <IVContext.Provider value={ivs}>{children}</IVContext.Provider>
    </Context.Provider>
  );
}
