import React, { FC } from 'react';

import { useCandidate, CandidateActionTypes } from '../hooks/useCandidate';

import { IVFloor, IV_FLOORS } from '../data/ivFloor';
import { useSettings } from '../hooks/useSettings';

const CandidateBuilderIVFloor: FC = () => {
  const { candidate, dispatch } = useCandidate();
  const { settings } = useSettings();

  return (
    <label className='block min-w-0 mb-2 col-span-full lg:w-80'>
      <span className='text-xs max-[359px]:text-[11px] max-[374px]:tracking-tight text-gray-500 dark:text-gray-400 max-md:block'>
        IV floor
      </span>

      <select
        onChange={(evt) =>
          dispatch({
            type: CandidateActionTypes.Floor,
            payload: parseInt(evt.target.value) as IVFloor,
          })
        }
        value={candidate.floor}
        className='block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
      >
        {IV_FLOORS.filter((floor) => {
          if (settings.allowImpossibleFloors) {
            return true;
          } else {
            return floor.value >= (candidate.species.defaultForm.floor ?? 0);
          }
        }).map((floor) => (
          <option key={floor.value} value={floor.value}>
            {floor.name !== null
              ? `${floor.value} - ${floor.name}`
              : floor.value}
          </option>
        ))}
      </select>
    </label>
  );
};

export default CandidateBuilderIVFloor;
