import React, { FC } from 'react';

import {
  useCandidate,
  useCandidateIVs,
  CandidateActionTypes,
} from '../hooks/useCandidate';
import { IVSelector } from './IVSelector';

const CandidateBuilderIVs: FC = () => {
  const { candidate, dispatch } = useCandidate();
  const ivs = useCandidateIVs();

  return (
    <IVSelector
      ivs={ivs}
      floor={candidate.floor}
      onChange={(stat, value) =>
        dispatch({ type: CandidateActionTypes.IV, payload: { stat, value } })
      }
    />
  );
};

export default CandidateBuilderIVs;
