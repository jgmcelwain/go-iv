import { Dispatch as ReactDispatch } from 'react';

import { IV } from '../../data/iv';
import { IVFloor } from '../../data/ivFloor';
import { StatKey, RankableMetric } from '../../data/stat';
import { PokemonSelection } from '../../data/pokedex';
import { ActionMap } from '../../utils/actionMap';

import { Candidate } from '.';
import { getCandidateOptions } from './getInitialCandidate';

export enum CandidateActionTypes {
  Species,
  IV,
  Floor,
  RankingMetric,
  MinimumLevel,
  RestoreDefaults,
}

type PayloadTypes = {
  [CandidateActionTypes.Species]: PokemonSelection;
  [CandidateActionTypes.IV]: { stat: StatKey; value: IV };
  [CandidateActionTypes.Floor]: IVFloor;
  [CandidateActionTypes.RankingMetric]: RankableMetric;
  [CandidateActionTypes.MinimumLevel]: number;
  [CandidateActionTypes.RestoreDefaults]: undefined;
};

type Action = ActionMap<PayloadTypes>[keyof ActionMap<PayloadTypes>];
export type Dispatch = ReactDispatch<Action>;

function applyFloor(state: Candidate): Candidate {
  const { floor } = state;
  return {
    ...state,
    ivs: {
      atk: Math.max(state.ivs.atk, floor) as IV,
      def: Math.max(state.ivs.def, floor) as IV,
      sta: Math.max(state.ivs.sta, floor) as IV,
    },
  };
}

export function candidateReducer(state: Candidate, action: Action): Candidate {
  switch (action.type) {
    case CandidateActionTypes.Species: {
      const species = action.payload;
      return applyFloor({
        ...state,
        species,
        floor: species.defaultForm.floor ?? 0,
      });
    }
    case CandidateActionTypes.RestoreDefaults: {
      return applyFloor({ ...state, ...getCandidateOptions(state.species) });
    }
    case CandidateActionTypes.IV: {
      const ivKey = action.payload.stat;

      return {
        ...state,
        ivs: {
          ...state.ivs,
          [ivKey]: action.payload.value,
        },
      };
    }
    case CandidateActionTypes.Floor:
      return applyFloor({ ...state, floor: action.payload });
    case CandidateActionTypes.RankingMetric: {
      return {
        ...state,
        rankingMetric: action.payload,
      };
    }
    case CandidateActionTypes.MinimumLevel: {
      return {
        ...state,
        minimumLevel: action.payload,
      };
    }
    default: {
      return state;
    }
  }
}
