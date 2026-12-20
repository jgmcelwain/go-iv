import React, { FC } from 'react';

import { useCandidate, CandidateActionTypes } from '../hooks/useCandidate';

const CandidateBuilderMinimumLevel: FC = () => {
  const { candidate, dispatch } = useCandidate();

  return (
    <label className='block min-w-0 mb-2'>
      <span className='text-xs text-gray-500 dark:text-gray-400'>
        Minimum level
      </span>

      <select
        onChange={(evt) =>
          dispatch({
            type: CandidateActionTypes.MinimumLevel,
            payload: Number(evt.target.value),
          })
        }
        value={candidate.minimumLevel}
        className='block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
      >
        <option value={1}>1</option>
        <option value={15}>15 - Research</option>
        <option value={20}>20 - Raid</option>
        <option value={25}>25 - Purified</option>

        <option disabled>---</option>

        {Array.from({ length: 100 }).map((_, i) => (
          <option key={i} value={(i + 1) / 2 + 0.5}>
            {(i + 1) / 2 + 0.5}
          </option>
        ))}
      </select>
    </label>
  );
};

export default CandidateBuilderMinimumLevel;
