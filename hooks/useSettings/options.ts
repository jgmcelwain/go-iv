import { LEAGUES, type LeagueKey } from '../../data/league';
import type { Settings } from './defaults';
import { SettingsActionTypes } from './settingsReducer';

export const levelCapOptions = [
  { value: 'on', label: 'Always' },
  { value: 'smart', label: 'When it matters' },
  { value: 'off', label: 'Never' },
] as const;

export const smartLevelDescription =
  '“When it matters” shows level 51 only if it changes a ranking.';

export const scpOption = {
  label: 'Show SCP Instead of Stat Product',
  description:
    'SCP is the stat product on a scale similar to CP. Ranks and percentages stay the same.',
};

export function orderedLeagues(order: LeagueKey[]) {
  return [...LEAGUES].sort(
    (a, b) => order.indexOf(a.key) - order.indexOf(b.key),
  );
}

export function candidateOptions(settings: Settings) {
  return (
    [
      {
        type: SettingsActionTypes.Speculative,
        label: 'Show Speculative Pokémon',
        description:
          'Include unreleased Pokémon, forms and Megas. Stats are estimates.',
        value: settings.showSpeculative,
      },
      {
        type: SettingsActionTypes.ImpossibleFloors,
        label: 'Allow Impossible IV Floors',
        description: 'Pick any IV floor, even one that Pokémon can’t have.',
        value: settings.allowImpossibleFloors,
      },
      {
        type: SettingsActionTypes.LegacyIVDropdowns,
        label: 'Use Legacy IV Dropdowns',
        description: 'Choose IVs from dropdown menus.',
        value: settings.useLegacyIVDropdowns,
      },
      {
        type: SettingsActionTypes.InvertIVDropdown,
        label: 'Invert IV Dropdown',
        description: 'List IVs from 15 down to 0.',
        value: settings.invertIVDropdown,
        hidden: !settings.useLegacyIVDropdowns,
      },
    ] as const
  ).filter((option) => !('hidden' in option && option.hidden));
}
