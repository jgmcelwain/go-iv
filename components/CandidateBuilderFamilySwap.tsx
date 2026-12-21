import React, { FC } from 'react';

import { PokemonSelection } from '../data/pokedex';

import { CandidateActionTypes, useCandidate } from '../hooks/useCandidate';
import { usePokemonSelections } from '../hooks/usePokedex';

import { RadioGroup } from '@headlessui/react';
import SpeciesTypeIcons from './SpeciesTypeIcons';

const CandidateBuilderFamilySwap: FC = () => {
  const { candidate, dispatch } = useCandidate();
  const pokedex = usePokemonSelections();

  const iterableFamily = pokedex
    .familyMembers(candidate.species.defaultForm.family.id)
    .sort((a, b) => a.defaultForm.family.stage - b.defaultForm.family.stage);

  if (iterableFamily.length === 0) return null;

  return (
    <RadioGroup
      value={candidate.species}
      by='id'
      onChange={(val: PokemonSelection) =>
        dispatch({ type: CandidateActionTypes.Species, payload: val })
      }
      as='div'
      className='flex flex-wrap items-center w-full gap-2 mb-2 max-md:order-first md:col-span-full'
    >
      <RadioGroup.Label className='sr-only'>
        Other family members
      </RadioGroup.Label>

      {iterableFamily.map((familyMember) => (
        <RadioGroup.Option
          key={familyMember.id}
          value={familyMember}
          className='rounded-lg cursor-pointer focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900'
        >
          {({ checked }) => (
            <div
              className={`flex justify-start items-center transition-colors border py-1 pr-2 pl-[5px] hover:text-blue-500 dark:hover:text-blue-300 rounded-lg bg-white dark:bg-gray-800 ${
                checked
                  ? 'text-blue-500 dark:text-blue-300 border-gray-200 dark:border-gray-700'
                  : 'text-gray-500 dark:text-gray-400 border-gray-100 dark:border-transparent'
              }`}
            >
              <SpeciesTypeIcons types={familyMember.defaultForm.types} />

              <RadioGroup.Label
                className='ml-1.5 text-sm font-semibold'
                as='span'
              >
                {familyMember.name}
              </RadioGroup.Label>
            </div>
          )}
        </RadioGroup.Option>
      ))}
    </RadioGroup>
  );
};

export default CandidateBuilderFamilySwap;
