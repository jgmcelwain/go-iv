import { Dispatch as ReactDispatch } from 'react';
import { Settings } from '.';

import { LeagueKey } from '../../data/league';
import { OutputDataKey } from '../../data/outputData';
import { ActionMap } from '../../utils/actionMap';

export enum SettingsActionTypes {
  League,
  LeagueOrder,
  Level51,
  OutputData,
  Speculative,
  ImpossibleFloors,
  LegacyIVDropdowns,
  InvertIVDropdown,
  Layout,
  MobileLayout,
  ShowSCP,
}
type PayloadTypes = {
  [SettingsActionTypes.League]: { key: LeagueKey; value: boolean };
  [SettingsActionTypes.LeagueOrder]: LeagueKey[];
  [SettingsActionTypes.Level51]: Settings['level51'];
  [SettingsActionTypes.OutputData]: {
    key: OutputDataKey;
    value: boolean;
  };
  [SettingsActionTypes.Speculative]: boolean;
  [SettingsActionTypes.ImpossibleFloors]: boolean;
  [SettingsActionTypes.LegacyIVDropdowns]: boolean;
  [SettingsActionTypes.InvertIVDropdown]: boolean;
  [SettingsActionTypes.Layout]: Settings['layout'];
  [SettingsActionTypes.MobileLayout]: Settings['mobileLayout'];
  [SettingsActionTypes.ShowSCP]: boolean;
};
type Action = ActionMap<PayloadTypes>[keyof ActionMap<PayloadTypes>];
export type Dispatch = ReactDispatch<Action>;

export function settingsReducer(state: Settings, action: Action): Settings {
  switch (action.type) {
    case SettingsActionTypes.League: {
      return {
        ...state,
        leagues: {
          ...state.leagues,
          [action.payload.key]: action.payload.value,
        },
      };
    }
    case SettingsActionTypes.LeagueOrder: {
      return {
        ...state,
        leagueOrder: action.payload,
      };
    }
    case SettingsActionTypes.Level51: {
      return { ...state, level51: action.payload };
    }
    case SettingsActionTypes.OutputData: {
      return {
        ...state,
        outputData: {
          ...state.outputData,
          [action.payload.key]: action.payload.value,
        },
      };
    }
    case SettingsActionTypes.Speculative: {
      return {
        ...state,
        showSpeculative: action.payload,
      };
    }
    case SettingsActionTypes.ImpossibleFloors: {
      return {
        ...state,
        allowImpossibleFloors: action.payload,
      };
    }
    case SettingsActionTypes.LegacyIVDropdowns:
      return { ...state, useLegacyIVDropdowns: action.payload };
    case SettingsActionTypes.InvertIVDropdown: {
      return {
        ...state,
        invertIVDropdown: action.payload,
      };
    }
    case SettingsActionTypes.ShowSCP:
      return { ...state, showSCP: action.payload };
    case SettingsActionTypes.MobileLayout:
      return { ...state, mobileLayout: action.payload };
    case SettingsActionTypes.Layout: {
      return {
        ...state,
        layout: action.payload,
      };
    }
    default: {
      return state;
    }
  }
}
