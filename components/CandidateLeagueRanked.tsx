import React, { FC } from 'react';

import { LEVEL_CAPS } from '../data/levelCap';

import { useSettings } from '../hooks/useSettings';
import { useCandidate } from '../hooks/useCandidate';

import * as CandidateLeagueTableCells from './CandidateLeagueTableCells';
import CandidateLeagueRankedAtLevelCap from './CandidateLeagueRankedAtLevelCap';
import { useLeague } from '../hooks/useLeague';
import { useScrolledSideways } from '../hooks/useScrolledSideways';

const CandidateLeagueRanked: FC = () => {
  const { candidate } = useCandidate();
  const { settings } = useSettings();
  const { rankers } = useLeague();
  const hasForms = candidate.species.forms.length > 1;
  const [scrolledSideways, trackSidewaysScroll] = useScrolledSideways();
  const sticky = CandidateLeagueTableCells.stickyColumns(
    hasForms,
    settings.outputData.rank,
  );

  return (
    <section
      onScroll={trackSidewaysScroll}
      data-scrolled={scrolledSideways || undefined}
      className='safe-scroll group w-full overflow-x-scroll'
    >
      <table className='w-full border-separate border-spacing-0 table-fixed'>
        <thead>
          <tr>
            {hasForms && (
              <CandidateLeagueTableCells.Header
                widthClass='w-44'
                className={sticky.form}
              >
                Form
              </CandidateLeagueTableCells.Header>
            )}
            {settings.outputData.rank && (
              <CandidateLeagueTableCells.Header
                widthClass='w-16'
                className={sticky.rank}
              >
                Rank
              </CandidateLeagueTableCells.Header>
            )}

            {settings.outputData.cp && (
              <CandidateLeagueTableCells.Header widthClass='w-16'>
                CP
              </CandidateLeagueTableCells.Header>
            )}

            {settings.outputData.level && (
              <CandidateLeagueTableCells.Header>
                Level
              </CandidateLeagueTableCells.Header>
            )}

            {settings.outputData.xlCandy && (
              <CandidateLeagueTableCells.Header widthClass='w-16'>
                XL
              </CandidateLeagueTableCells.Header>
            )}

            {settings.outputData.statProduct && (
              <CandidateLeagueTableCells.Header widthClass='w-28'>
                {settings.showSCP ? 'SCP' : 'Stat Prod'}
              </CandidateLeagueTableCells.Header>
            )}

            {settings.outputData.stats && (
              <>
                <CandidateLeagueTableCells.Header>
                  Atk
                </CandidateLeagueTableCells.Header>
                <CandidateLeagueTableCells.Header>
                  Def
                </CandidateLeagueTableCells.Header>
                <CandidateLeagueTableCells.Header>
                  Sta
                </CandidateLeagueTableCells.Header>
              </>
            )}

            {settings.outputData.bulkProduct && (
              <CandidateLeagueTableCells.Header widthClass='w-28'>
                Bulk Prod
              </CandidateLeagueTableCells.Header>
            )}

            <CandidateLeagueTableCells.Header />
          </tr>
        </thead>

        {LEVEL_CAPS.map((levelCap) => {
          const forms = Array.from(rankers).filter(
            ([, rank]) => rank[levelCap.level],
          );
          if (!forms.length) return null;
          return (
            <tbody
              key={levelCap.level}
              className={
                hasForms
                  ? '[&>tr>td]:py-1.5 [&>tr+tr>td]:border-t-0'
                  : undefined
              }
            >
              {forms.map(([species]) => (
                <CandidateLeagueRankedAtLevelCap
                  key={species.id}
                  levelCap={levelCap}
                  species={species}
                />
              ))}
            </tbody>
          );
        })}
      </table>
    </section>
  );
};

export default CandidateLeagueRanked;
