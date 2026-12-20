import React, { FC } from 'react';

import { useCandidate, CandidateActionTypes } from '../hooks/useCandidate';

import { RankableMetric, RANKABLE_METRICS } from '../data/stat';

const CandidateBuilderRankingMetric: FC = () => {
  const { candidate, dispatch } = useCandidate();

  return (
    <label className='block min-w-0 mb-2'>
      <span className='text-xs text-gray-500 dark:text-gray-400'>Rank by</span>

      <select
        onChange={(evt) =>
          dispatch({
            type: CandidateActionTypes.RankingMetric,
            payload: evt.target.value as RankableMetric,
          })
        }
        value={candidate.rankingMetric}
        className='block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
      >
        {RANKABLE_METRICS.map((rankableMetric) => (
          <option key={rankableMetric.key} value={rankableMetric.key}>
            {rankableMetric.name}
          </option>
        ))}
      </select>
    </label>
  );
};

export default CandidateBuilderRankingMetric;
