import React, { FC } from 'react';

import { useCandidate, useCandidateIVs } from '../hooks/useCandidate';
import { MEGA_POKEMON } from '../lib/megaLeagueSpreads';

import CandidateBuilderStickyHeader from './CandidateBuilderStickyHeader';
import CandidateBuilderSpecies from './CandidateBuilderSpecies';
import CandidateBuilderFamilySwap from './CandidateBuilderFamilySwap';
import CandidateBuilderIVs from './CandidateBuilderIVs';
import CandidateBuilderIVFloor from './CandidateBuilderIVFloor';
import CandidateBuilderMinimumLevel from './CandidateBuilderMinimumLevel';
import CandidateBuilderRankingMetric from './CandidateBuilderRankingMetric';
import { useOfferMegaLink } from './AppHeader';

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

const CandidateBuilder: FC = () => {
  return (
    <>
      <CandidateMegaLink />
      <CandidateBuilderStickyHeader />

      <section className='flex flex-wrap items-start justify-start w-full px-4 mb-4 sm:px-0'>
        <CandidateBuilderSpecies />

        <CandidateBuilderIVs />

        <CandidateBuilderIVFloor />

        <CandidateBuilderRankingMetric />

        <CandidateBuilderMinimumLevel />

        <CandidateBuilderFamilySwap />
      </section>
    </>
  );
};

export default CandidateBuilder;
