import React, { FC } from 'react';

import { LEAGUES } from '../data/league';
import { LEVEL_CAPS, Level51Mode } from '../data/levelCap';
import { OUTPUT_DATA } from '../data/outputData';

import { useSettings, SettingsActionTypes } from '../hooks/useSettings';

import Head from 'next/head';
import { RadioGroup } from '@headlessui/react';
import { SEGMENTS, segmentStyle } from '../components/segmentStyles';
import SettingsSection from '../components/SettingsSection';
import SettingsSectionItem from '../components/SettingsSectionItem';
import SettingsSectionItemToggle from '../components/SettingsSectionItemToggle';
import SettingsSectionItemLeaguePosition from '../components/SettingsSectionItemLeaguePosition';

const LEVEL_CAP_OPTIONS = [
  { value: 'on', label: 'Always on' },
  { value: 'smart', label: 'Smart enable' },
  { value: 'off', label: 'Always off' },
] as const;

const SettingsPage: FC = () => {
  const { settings, dispatch } = useSettings();

  return (
    <div className='grid items-start w-full grid-cols-1 gap-12 -mt-2 md:gap-8 lg:grid-cols-2 md:mt-4'>
      <Head>
        <title>Settings • GOIV.app</title>
      </Head>

      <SettingsSection id='leagues' title='Leagues'>
        <SettingsSectionItem>
          <SettingsSectionItemToggle
            label='Grid View on Mobile'
            description='Show leagues in two columns on smaller screens.'
            value={settings.mobileLayout === 'grid'}
            onInput={(grid) =>
              dispatch({
                type: SettingsActionTypes.MobileLayout,
                payload: grid ? 'grid' : 'list',
              })
            }
          />
        </SettingsSectionItem>

        <SettingsSectionItem>
          <SettingsSectionItemToggle
            label='Grid View on Desktop'
            description='Show leagues in two columns on larger screens.'
            value={settings.layout === 'grid'}
            onInput={(grid) =>
              dispatch({
                type: SettingsActionTypes.Layout,
                payload: grid ? 'grid' : 'list',
              })
            }
          />
        </SettingsSectionItem>

        {LEAGUES.sort(
          (a, b) =>
            settings.leagueOrder.indexOf(a.key) -
            settings.leagueOrder.indexOf(b.key),
        ).map((league) => (
          <SettingsSectionItem key={league.key}>
            <SettingsSectionItemLeaguePosition league={league} />

            <SettingsSectionItemToggle
              key={league.key}
              onInput={(value) =>
                dispatch({
                  type: SettingsActionTypes.League,
                  payload: { key: league.key, value },
                })
              }
              value={settings.leagues[league.key]}
              label={league.name}
              description={`Max CP: ${league.cp}`}
            />
          </SettingsSectionItem>
        ))}
      </SettingsSection>

      <SettingsSection id='level-caps' title='Level Caps'>
        {LEVEL_CAPS.map(({ level, name, description }) => {
          const fixed = level === 50;
          const options = LEVEL_CAP_OPTIONS.filter(
            ({ value }) => !fixed || value === 'on',
          );
          return (
            <SettingsSectionItem key={level}>
              <RadioGroup
                className='w-full'
                disabled={fixed}
                value={fixed ? 'on' : settings.level51}
                onChange={(payload: Level51Mode) =>
                  dispatch({ type: SettingsActionTypes.Level51, payload })
                }
              >
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <RadioGroup.Label as='div'>
                    <p className='font-semibold'>{name}</p>
                    <p className='text-sm text-gray-500 dark:text-gray-400'>
                      {description}
                    </p>
                  </RadioGroup.Label>
                  <div
                    className={`${SEGMENTS} ${
                      fixed
                        ? 'min-w-[6rem]'
                        : 'w-full sm:w-auto lg:w-full xl:w-auto'
                    }`}
                  >
                    {options.map(({ value, label }) => (
                      <RadioGroup.Option
                        key={value}
                        value={value}
                        className={({ checked }) => segmentStyle(checked)}
                      >
                        {label}
                      </RadioGroup.Option>
                    ))}
                  </div>
                </div>
                {!fixed && (
                  <RadioGroup.Description className='mt-3 text-sm text-gray-500 dark:text-gray-400'>
                    Smart enable shows Level 51 only when at least one IV spread
                    ranks differently than at Level 50.
                  </RadioGroup.Description>
                )}
              </RadioGroup>
            </SettingsSectionItem>
          );
        })}
      </SettingsSection>

      <SettingsSection id='displayed-fields' title='Output Fields'>
        <SettingsSectionItem>
          <SettingsSectionItemToggle
            onInput={(value) =>
              dispatch({ type: SettingsActionTypes.ShowSCP, payload: value })
            }
            value={settings.showSCP}
            label='Show SCP Instead of Stat Product'
            description='SCP is the Stat Product on a scale similar to CP, as used by 9db. Ranks and percentages stay the same.'
          />
        </SettingsSectionItem>

        {OUTPUT_DATA.map((outputField) => (
          <SettingsSectionItem key={outputField.key}>
            <SettingsSectionItemToggle
              onInput={(value) =>
                dispatch({
                  type: SettingsActionTypes.OutputData,
                  payload: { key: outputField.key, value },
                })
              }
              value={settings.outputData[outputField.key]}
              label={outputField.name}
              description={outputField.description}
            />
          </SettingsSectionItem>
        ))}
      </SettingsSection>

      <SettingsSection id='data-sources' title='Candidate Creation'>
        <SettingsSectionItem>
          <SettingsSectionItemToggle
            onInput={(value) =>
              dispatch({
                type: SettingsActionTypes.Speculative,
                payload: value,
              })
            }
            value={settings.showSpeculative}
            label='Show Speculative Pokémon'
            description='Unreleased Generations, Forms and Mega Evolutions. For some speculative Pokémon this will include multiple variations with different stat nerfs based on similar cases in the past.'
          />
        </SettingsSectionItem>

        <SettingsSectionItem>
          <SettingsSectionItemToggle
            onInput={(value) =>
              dispatch({
                type: SettingsActionTypes.ImpossibleFloors,
                payload: value,
              })
            }
            value={settings.allowImpossibleFloors}
            label='Allow Impossible IV Floors'
            description='Allow any IV floor to be picked when creating a Candidate, regardless of acquisition method limitations.'
          />
        </SettingsSectionItem>

        <SettingsSectionItem>
          <SettingsSectionItemToggle
            onInput={(value) =>
              dispatch({
                type: SettingsActionTypes.LegacyIVDropdowns,
                payload: value,
              })
            }
            value={settings.useLegacyIVDropdowns}
            label='Use Legacy IV Dropdowns'
            description='Choose Attack, Defense, and Stamina IVs from dropdown menus.'
          />
        </SettingsSectionItem>

        {settings.useLegacyIVDropdowns && (
          <SettingsSectionItem>
            <SettingsSectionItemToggle
              onInput={(value) =>
                dispatch({
                  type: SettingsActionTypes.InvertIVDropdown,
                  payload: value,
                })
              }
              value={settings.invertIVDropdown}
              label='Invert IV Dropdown'
              description='List IV options from 15-0 (descending) instead of 0-15 (ascending).'
            />
          </SettingsSectionItem>
        )}
      </SettingsSection>
    </div>
  );
};

export default SettingsPage;
