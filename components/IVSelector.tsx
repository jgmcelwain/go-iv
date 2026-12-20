import React, { FC, useId, useState } from 'react';
import { MinusIcon, PlusIcon } from '@heroicons/react/solid';

import { IV, IV_RANGE, MAX_IV } from '../data/iv';
import { IVFloor } from '../data/ivFloor';
import { PokemonIVs } from '../data/pokedex';
import { STATS, StatKey } from '../data/stat';
import { useSettings } from '../hooks/useSettings';
import { tidyNumericInput } from '../utils/tidyNumericInput';

const BUTTON =
  'flex items-center justify-center flex-1 touch-manipulation rounded-md text-blue-600 dark:text-blue-300 [@media(hover:hover)]:enabled:hover:bg-blue-50 dark:[@media(hover:hover)]:enabled:hover:bg-blue-900/50 enabled:active:bg-blue-100 dark:enabled:active:bg-blue-900 disabled:text-gray-300 dark:disabled:text-gray-600 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900';

export function parseIVInput(text: string, floor: IVFloor) {
  if (text === '' || (text === '1' && floor > 1)) return text;
  if (!/^\d{1,2}$/.test(text)) return null;
  return tidyNumericInput<IV>(Number(text), floor, MAX_IV);
}

function useIVInput(value: IV, floor: IVFloor, onChange: (value: IV) => void) {
  const [partial, setPartial] = useState<string | null>(null);

  function step(delta: -1 | 1) {
    setPartial(null);
    const next = tidyNumericInput<IV>(value + delta, floor, MAX_IV);
    if (next !== value) onChange(next);
  }

  return {
    step,
    value: partial ?? value,
    onChange: (evt: React.ChangeEvent<HTMLInputElement>) => {
      const next = parseIVInput(evt.currentTarget.value, floor);
      if (next === null) return;
      if (typeof next === 'string') return setPartial(next);
      setPartial(null);
      onChange(next);
    },
    onBlur: () => setPartial(null),
    onKeyDown: (evt: React.KeyboardEvent<HTMLInputElement>) => {
      if (evt.key === 'Enter') evt.currentTarget.blur();
      if (evt.key === 'ArrowUp' || evt.key === 'ArrowDown') {
        evt.preventDefault();
        step(evt.key === 'ArrowUp' ? 1 : -1);
      }
    },
  };
}

const IVInput: FC<{
  id: string;
  label: string;
  value: IV;
  floor: IVFloor;
  onChange: (value: IV) => void;
}> = ({ id, label, value, floor, onChange }) => {
  const { step, ...input } = useIVInput(value, floor, onChange);

  return (
    <div className='flex mt-1 form-input !p-0'>
      <button
        type='button'
        tabIndex={-1}
        aria-label={`Decrease ${label}`}
        className={BUTTON}
        disabled={value <= floor}
        onClick={() => step(-1)}
      >
        <MinusIcon className='w-4 h-4' aria-hidden />
      </button>
      <input
        id={id}
        type='text'
        role='spinbutton'
        aria-valuemin={floor}
        aria-valuemax={MAX_IV}
        aria-valuenow={value}
        inputMode='numeric'
        maxLength={2}
        {...input}
        onFocus={(evt) => evt.currentTarget.select()}
        className='w-8 py-2 [.opponent-fields_&]:py-1.5 text-base font-semibold text-center bg-transparent rounded-md tabular-nums focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
      />
      <button
        type='button'
        tabIndex={-1}
        aria-label={`Increase ${label}`}
        className={BUTTON}
        disabled={value >= MAX_IV}
        onClick={() => step(1)}
      >
        <PlusIcon className='w-4 h-4' aria-hidden />
      </button>
    </div>
  );
};

type IVProps = {
  ivs: PokemonIVs;
  floor: IVFloor;
  onChange: (stat: StatKey, value: IV) => void;
};

export const IVFields: FC<IVProps> = ({ ivs, floor, onChange }) => {
  const { settings } = useSettings();
  const id = useId();
  const options = IV_RANGE.slice(floor);
  if (settings.invertIVDropdown) options.reverse();

  return (
    <>
      {STATS.map(({ key, name }) => {
        const label = `${name} IV`;
        const inputId = `${id}-${key}`;
        return (
          <div key={key}>
            <label
              htmlFor={inputId}
              className='text-xs text-gray-500 dark:text-gray-400'
            >
              {label}
            </label>
            {settings.useLegacyIVDropdowns ? (
              <select
                id={inputId}
                value={ivs[key]}
                onChange={(evt) =>
                  onChange(key, Number(evt.target.value) as IV)
                }
                className='block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
              >
                {options.map((iv) => (
                  <option key={iv} value={iv}>
                    {iv}
                  </option>
                ))}
              </select>
            ) : (
              <IVInput
                id={inputId}
                label={label}
                value={ivs[key]}
                floor={floor}
                onChange={(value) => onChange(key, value)}
              />
            )}
          </div>
        );
      })}
    </>
  );
};

export const IVSelector: FC<IVProps> = (props) => {
  const { settings } = useSettings();
  return (
    <div
      className={`grid grid-cols-3 gap-2 mb-2 ${
        settings.useLegacyIVDropdowns ? 'mr-6' : 'w-full sm:w-96 sm:mr-6'
      }`}
    >
      <IVFields {...props} />
    </div>
  );
};
