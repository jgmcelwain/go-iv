import React, { FC } from 'react';

import { getRankedSpreadColors } from '../utils/getRankColors';

import { xlCount } from '../lib/xlCount';
import { useSettings } from '../hooks/useSettings';
import { useCandidate, useCandidateIVs } from '../hooks/useCandidate';
import { useLeague } from '../hooks/useLeague';
import { formatProduct } from '../utils/formatProduct';
import { formatValue } from '../utils/formatValue';

import { IV_FLOORS } from '../data/ivFloor';
import { LevelCap } from '../data/levelCap';

import * as CandidateLeagueTableCells from './CandidateLeagueTableCells';
import CandidateLeagueTableCellsPercentOfMax from './CandidateLeagueTableCellsPercentOfMax';
import { ViewListIcon } from '@heroicons/react/solid';
import { RankedSpreadLevel } from './RankedSpreadLevel';
import { Pokemon } from '../data/pokedex';

const CandidateLeagueRankedAtLevelCap: FC<{
  levelCap: LevelCap;
  species: Pokemon;
}> = ({ levelCap, species }) => {
  const { league, setInspectedLevelCap, rankers } = useLeague();
  const { candidate } = useCandidate();
  const { settings } = useSettings();
  const ivs = useCandidateIVs();
  const candidateAtLevel = rankers.get(species)?.[levelCap.level]?.(ivs);
  const hasForms = candidate.species.forms.length > 1;
  const sticky = CandidateLeagueTableCells.stickyColumns(
    hasForms,
    settings.outputData.rank,
  );
  const formLabel = hasForms ? (
    <CandidateLeagueTableCells.Body className={`${sticky.form} bg-inherit`}>
      {species.name}
    </CandidateLeagueTableCells.Body>
  ) : null;
  const rankCellClass = `${sticky.rank} bg-inherit`;

  const floor = IV_FLOORS.find((ivFloor) => ivFloor.value === candidate.floor);
  if (floor === undefined) {
    throw new Error('No matching IV floor could be found.');
  }

  const colors = getRankedSpreadColors(
    candidateAtLevel,
    candidate.rankingMetric,
  );

  const viewAllSpreadButton = (
    <button
      onClick={() => setInspectedLevelCap(levelCap, species)}
      className='focus-visible-ring p-0.5 rounded mr-2'
      title={`View top ${league.name} IV spreads for ${species.name}, Level ${
        candidate.minimumLevel
      }-${levelCap.level}, ${
        floor.name !== null ? `${floor.name} - ${floor.value}` : floor.value
      }`}
    >
      <ViewListIcon className='w-4 h-4' />
    </button>
  );

  if (candidateAtLevel === undefined) {
    const columnCount = [
      settings.outputData.cp,
      settings.outputData.statProduct,
      settings.outputData.stats,
      settings.outputData.stats,
      settings.outputData.stats,
      settings.outputData.bulkProduct,
    ].filter(Boolean).length;

    return (
      <tr
        onClick={() => setInspectedLevelCap(levelCap, species)}
        className={`${colors.background} ${colors.text} cursor-pointer`}
      >
        {formLabel}
        {settings.outputData.rank && (
          <CandidateLeagueTableCells.Body className={rankCellClass}>
            ?
          </CandidateLeagueTableCells.Body>
        )}

        {settings.outputData.level && (
          <CandidateLeagueTableCells.Body>
            <>
              ?
              {league.cp !== 10000 && (
                <span className='text-xs'> /{levelCap.level}</span>
              )}
            </>
          </CandidateLeagueTableCells.Body>
        )}

        <CandidateLeagueTableCells.Body colSpan={columnCount}>
          <p className='text-sm'>
            Could not find a ranked spread matching the candidate's IVs
          </p>
        </CandidateLeagueTableCells.Body>

        <CandidateLeagueTableCells.Body right>
          {viewAllSpreadButton}
        </CandidateLeagueTableCells.Body>
      </tr>
    );
  }

  return (
    <tr
      onClick={() => setInspectedLevelCap(levelCap, species)}
      className={`${colors.background} ${colors.text} cursor-pointer`}
    >
      {formLabel}
      {settings.outputData.rank && (
        <CandidateLeagueTableCells.Body className={rankCellClass}>
          {candidateAtLevel.rank}
        </CandidateLeagueTableCells.Body>
      )}

      {settings.outputData.cp && (
        <CandidateLeagueTableCells.Body>
          {candidateAtLevel.cp}
        </CandidateLeagueTableCells.Body>
      )}

      {settings.outputData.level && (
        <CandidateLeagueTableCells.Body>
          <>
            <RankedSpreadLevel {...candidateAtLevel} />
            {league.cp !== 10000 && (
              <span className='text-xs'> /{levelCap.level}</span>
            )}
          </>
        </CandidateLeagueTableCells.Body>
      )}

      {settings.outputData.xlCandy && (
        <CandidateLeagueTableCells.Body>
          {xlCount(candidateAtLevel.level)}
        </CandidateLeagueTableCells.Body>
      )}

      {settings.outputData.statProduct && (
        <CandidateLeagueTableCells.Body>
          <>
            <span
              title={
                settings.showSCP
                  ? undefined
                  : candidateAtLevel.product.value.toString()
              }
            >
              {formatProduct(candidateAtLevel.product.value, settings.showSCP)}
            </span>

            <CandidateLeagueTableCellsPercentOfMax
              value={candidateAtLevel.product.percentOfMax}
            />
          </>
        </CandidateLeagueTableCells.Body>
      )}

      {settings.outputData.stats && (
        <>
          <CandidateLeagueTableCells.Body>
            <span title={candidateAtLevel.stats.atk.value.toString()}>
              {formatValue(candidateAtLevel.stats.atk.value, 2)}
            </span>

            <CandidateLeagueTableCellsPercentOfMax
              value={candidateAtLevel.stats.atk.percentOfMax}
            />
          </CandidateLeagueTableCells.Body>
          <CandidateLeagueTableCells.Body>
            <span title={candidateAtLevel.stats.def.value.toString()}>
              {formatValue(candidateAtLevel.stats.def.value, 2)}
            </span>

            <CandidateLeagueTableCellsPercentOfMax
              value={candidateAtLevel.stats.def.percentOfMax}
            />
          </CandidateLeagueTableCells.Body>
          <CandidateLeagueTableCells.Body>
            <span>{formatValue(candidateAtLevel.stats.sta.value)}</span>

            <CandidateLeagueTableCellsPercentOfMax
              value={candidateAtLevel.stats.sta.percentOfMax}
            />
          </CandidateLeagueTableCells.Body>
        </>
      )}

      {settings.outputData.bulkProduct && (
        <CandidateLeagueTableCells.Body>
          <>
            <span title={candidateAtLevel.bulkProduct.value.toString()}>
              {formatValue(candidateAtLevel.bulkProduct.value, 2)}
            </span>

            <CandidateLeagueTableCellsPercentOfMax
              value={candidateAtLevel.bulkProduct.percentOfMax}
            />
          </>
        </CandidateLeagueTableCells.Body>
      )}

      <CandidateLeagueTableCells.Body right>
        {viewAllSpreadButton}
      </CandidateLeagueTableCells.Body>
    </tr>
  );
};

export default CandidateLeagueRankedAtLevelCap;
