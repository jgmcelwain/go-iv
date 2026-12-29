import React, { FC, PropsWithChildren } from 'react';

import {
  candidateOptions,
  orderedLeagues,
  levelCapOptions,
  scpOption,
  smartLevelDescription,
} from '../hooks/useSettings/options';
import { LEVEL_CAPS, Level51Mode } from '../data/levelCap';
import { OUTPUT_DATA } from '../data/outputData';

import { useSettings, SettingsActionTypes } from '../hooks/useSettings';

import { RadioGroup } from '@headlessui/react';
import { SEGMENTS, segmentStyle } from './segmentStyles';
import SettingsSection from './SettingsSection';
import SettingsSectionItem from './SettingsSectionItem';
import SettingsSectionItemToggle from './SettingsSectionItemToggle';
import SettingsSectionItemLeaguePosition from './SettingsSectionItemLeaguePosition';

const SettingsPage: FC<PropsWithChildren> = ({ children }) => {
  const { settings, dispatch } = useSettings();

  return (
    <div className='grid items-start w-full grid-cols-1 gap-12 -mt-2 md:gap-8 lg:grid-cols-2 md:mt-4'>
      {children}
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

        {orderedLeagues(settings.leagueOrder).map((league) => (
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
          const options = levelCapOptions.filter(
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
                    {smartLevelDescription}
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
            {...scpOption}
            value={settings.showSCP}
            onInput={(payload) =>
              dispatch({ type: SettingsActionTypes.ShowSCP, payload })
            }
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
        {candidateOptions(settings).map(
          ({ type, label, description, value }) => (
            <SettingsSectionItem key={type}>
              <SettingsSectionItemToggle
                onInput={(payload) => dispatch({ type, payload })}
                value={value}
                label={label}
                description={description}
              />
            </SettingsSectionItem>
          ),
        )}
      </SettingsSection>
    </div>
  );
};

export default SettingsPage;
