import { deepStrictEqual, strictEqual } from 'assert';
import { CandidateActionTypes, candidateReducer } from './candidateReducer';
import { getInitialCandidate } from './getInitialCandidate';

const restore = { type: CandidateActionTypes.RestoreDefaults } as const;
const azumarill = getInitialCandidate(
  { candidate: ['azumarill', '10', '14', '13'] },
  null,
);

deepStrictEqual(
  candidateReducer(
    { ...azumarill, floor: 10, minimumLevel: 20, rankingMetric: 'def' },
    restore,
  ),
  azumarill,
);

const mew = getInitialCandidate({ candidate: ['mew', '10', '12', '15'] }, null);
strictEqual(mew.floor, 10);
deepStrictEqual(
  candidateReducer(
    { ...mew, floor: 0, ivs: { atk: 0, def: 12, sta: 15 } },
    restore,
  ),
  mew,
);
