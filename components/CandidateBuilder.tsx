import React, { FC } from 'react';
import { Disclosure } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/solid';

import { useRankableMetrics } from '../hooks/useRankableMetrics';
import {
  CandidateActionTypes,
  getCandidateOptions,
  useCandidate,
  useCandidateIVs,
} from '../hooks/useCandidate';
import { MEGA_POKEMON } from '../lib/megaLeagueSpreads';

import CandidateBuilderStickyHeader from './CandidateBuilderStickyHeader';
import CandidateBuilderSpecies from './CandidateBuilderSpecies';
import CandidateBuilderFamilySwap from './CandidateBuilderFamilySwap';
import CandidateBuilderIVs from './CandidateBuilderIVs';
import CandidateBuilderIVFloor from './CandidateBuilderIVFloor';
import CandidateBuilderMinimumLevel from './CandidateBuilderMinimumLevel';
import CandidateBuilderRankingMetric from './CandidateBuilderRankingMetric';
import { useOfferMegaLink } from '../hooks/useMegaLink';

function CandidateMegaLink() {
  const { candidate } = useCandidate();
  const { id } = candidate.species.defaultForm;
  const { atk, def, sta } = useCandidateIVs();
  const megaPath = MEGA_POKEMON.some((pokemon) => pokemon.id === id)
    ? `/mega/${id}/${atk}/${def}/${sta}/${candidate.rankingMetric}`
    : null;

  useOfferMegaLink(megaPath);
  return null;
}

function CandidateOptions() {
  const { candidate, dispatch } = useCandidate();
  const defaults = getCandidateOptions(candidate.species);
  const metric = useRankableMetrics().find(
    ({ key }) => key === candidate.rankingMetric,
  );
  const summary = [
    candidate.floor !== defaults.floor && `IV floor ${candidate.floor}`,
    metric &&
      metric.key !== defaults.rankingMetric &&
      `Ranked by ${metric.name}`,
    candidate.minimumLevel !== defaults.minimumLevel &&
      `Min level ${candidate.minimumLevel}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Disclosure>
      <Disclosure.Button className='group -mt-2 w-full text-left text-sm text-gray-500 dark:text-gray-400 aria-expanded:text-gray-600 dark:aria-expanded:text-gray-300 rounded-lg focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900 md:hidden'>
        <span className='flex items-center gap-1.5 pt-3 pb-0.5 font-semibold'>
          Advanced options
          <ChevronDownIcon
            className='w-4 h-4 shrink-0 group-aria-expanded:rotate-180'
            aria-hidden
          />
        </span>
        <span className='block pb-3 empty:pb-5 text-xs max-[359px]:text-[11px] max-[374px]:tracking-tight tabular-nums group-aria-expanded:hidden'>
          {summary}
        </span>
      </Disclosure.Button>
      <Disclosure.Panel
        static
        className={({ open }) =>
          `w-full grid-cols-1 min-[360px]:grid-cols-2 gap-x-3 md:col-span-full md:flex md:max-[840px]:[&_select]:text-sm/6 md:max-[840px]:[&_select]:pl-2 md:max-[840px]:[&_select]:pr-8 lg:gap-x-6 ${
            open ? 'grid max-md:mb-4' : 'hidden'
          }`
        }
      >
        <CandidateBuilderIVFloor />
        <CandidateBuilderRankingMetric />
        <CandidateBuilderMinimumLevel />
        <button
          type='button'
          disabled={!summary}
          onClick={() =>
            dispatch({ type: CandidateActionTypes.RestoreDefaults })
          }
          className='col-span-full shrink-0 self-end justify-self-start min-h-[44px] mb-2 text-sm font-semibold text-blue-600 rounded-md disabled:text-gray-400 dark:text-blue-300 dark:disabled:text-gray-500 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900'
        >
          Restore defaults
        </button>
      </Disclosure.Panel>
    </Disclosure>
  );
}

const CandidateBuilder: FC = () => {
  return (
    <>
      <CandidateMegaLink />
      <CandidateBuilderStickyHeader />

      <section className='safe-controls flex flex-wrap items-start w-full px-4 sm:px-0 md:grid md:grid-cols-[20rem_minmax(0,1fr)] md:gap-x-6 md:mb-4'>
        <CandidateBuilderSpecies />
        <div className='contents md:flex md:col-start-2 md:row-start-1'>
          <CandidateBuilderIVs />
        </div>
        <CandidateBuilderFamilySwap />
        <CandidateOptions />
      </section>
    </>
  );
};

export default CandidateBuilder;
