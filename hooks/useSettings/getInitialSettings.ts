import { NextPageContext } from 'next';

import { parseCookies } from 'nookies';

import { Settings } from '.';

const defaultSettings: Settings = {
  leagues: { great: true, ultra: true, master: true, little: false },
  leagueOrder: ['great', 'ultra', 'master', 'little'],
  level51: 'smart',
  outputData: {
    level: true,
    rank: true,
    cp: true,
    xlCandy: true,
    stats: true,
    statProduct: true,
    bulkProduct: true,
    percent: true,
  },
  showSCP: false,
  showSpeculative: false,
  allowImpossibleFloors: true,
  useLegacyIVDropdowns: false,
  invertIVDropdown: false,
  layout: 'grid',
  mobileLayout: 'list',
};

export function getInitialSettings(ctx: NextPageContext): Settings {
  try {
    const { settings } = parseCookies(ctx);
    if (!settings) return defaultSettings;

    const { levelCaps, level51, ...saved } = JSON.parse(
      settings,
    ) as Partial<Settings> & {
      levelCaps?: { 51?: boolean };
    };
    const legacy = levelCaps?.[51];
    let mode = defaultSettings.level51;
    if (typeof legacy === 'boolean') mode = legacy ? 'on' : 'off';
    if (level51 === 'on' || level51 === 'off' || level51 === 'smart') {
      mode = level51;
    }
    return {
      ...defaultSettings,
      ...saved,
      level51: mode,
      outputData: { ...defaultSettings.outputData, ...saved.outputData },
    };
  } catch (err) {
    return defaultSettings;
  }
}
