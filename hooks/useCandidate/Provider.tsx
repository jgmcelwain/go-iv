import React, { FC, useReducer, useEffect, useMemo, ReactNode } from 'react';

import { CachedCandidate, Candidate, Context, IVContext } from '.';

import { useRouter } from 'next/router';
import { candidateReducer } from './candidateReducer';
import { cacheCandidate } from './cacheCandidate';
import { getInitialCandidate } from './getInitialCandidate';

function useCandidateState(cachedCandidate: CachedCandidate | null) {
  const router = useRouter();
  const [candidate, dispatch] = useReducer(
    candidateReducer,
    router.query,
    (query) => getInitialCandidate(query, cachedCandidate),
  );

  useSyncCandidateToCache(candidate);
  const { species, floor, rankingMetric, minimumLevel, ivs } = candidate;
  const setup = useMemo(
    () => ({
      candidate: { species, floor, rankingMetric, minimumLevel },
      dispatch,
    }),
    [species, floor, rankingMetric, minimumLevel, dispatch],
  );

  return { setup, ivs };
}

// waits for typing to settle so partial search matches aren't saved or
// reported to analytics
const CACHE_DELAY_MS = 500;

function useSyncCandidateToCache(candidate: Candidate) {
  useEffect(() => {
    const timeout = setTimeout(() => cacheCandidate(candidate), CACHE_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [candidate]);
}

export const Provider: FC<{
  cachedCandidate: CachedCandidate | null;
  children: ReactNode;
}> = ({ cachedCandidate, children }) => {
  const { setup, ivs } = useCandidateState(cachedCandidate);

  return (
    <Context.Provider value={setup}>
      <IVContext.Provider value={ivs}>{children}</IVContext.Provider>
    </Context.Provider>
  );
};
