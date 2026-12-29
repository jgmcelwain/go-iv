import React, {
  FC,
  ReactNode,
  memo,
  useEffectEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { RadioGroup } from '@headlessui/react';

import { LEVEL_CAPS, LevelCapNumber } from '../data/levelCap';
import { Pokemon } from '../data/pokedex';
import { RankableMetric } from '../data/stat';

import {
  initialMegaChoices,
  useMegaControls,
  useMegaSpreads,
  CP_MARGINS,
  type Choices,
  type Sort,
} from '../hooks/useMegaControls';
import { useScrolledSideways } from '../hooks/useScrolledSideways';

import { MegaLeagueSpread, ivsKey } from '../lib/megaLeagueSpreads';
import { getMetricPercent } from '../lib/generateRankedSpreads';
import { formatValue } from '../utils/formatValue';
import { isSubsequence } from '../utils/isSubsequence';
import { getPercentColors } from '../utils/getRankColors';
import * as CandidateLeagueTableCells from './CandidateLeagueTableCells';
import { RankedSpreadLevel } from './RankedSpreadLevel';
import { StickySummary } from './CandidateBuilderStickyHeader';
import { IVSelector } from './IVSelector';
import { PokemonList } from './PokemonList';
import MegaEvolutionIcon from './MegaEvolutionIcon';
import SpeciesTypeIcons from './SpeciesTypeIcons';

const formatPercent = (value: number) =>
  formatValue(value, 2, { style: 'percent' });

function findByName(list: Pokemon[], query: string) {
  const lowerQuery = query.trim().toLowerCase();
  if (!lowerQuery) return undefined;
  const names = list.map((pokemon) => pokemon.name.toLowerCase());
  const matchers = [
    (name: string) => name === lowerQuery,
    (name: string) => name.includes(lowerQuery),
    (name: string) => isSubsequence(lowerQuery, name),
  ];

  for (const matches of matchers) {
    const index = names.findIndex(matches);
    if (index !== -1) return list[index];
  }
}

function useNameInput(name: string) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (input.current && document.activeElement !== input.current) {
      input.current.value = name;
    }
  }, [name]);

  return input;
}

export type { Choices } from '../hooks/useMegaControls';
type Props = {
  savedChoices: Choices;
  resultsOnly?: boolean;
  spread?: string[];
  save: (choices: Choices) => void;
};
const SAVE_DELAY_MS = 500;

function useMegaReference({ savedChoices, spread, save, resultsOnly }: Props) {
  const [choices, setChoices] = useState(() =>
    initialMegaChoices(savedChoices, spread),
  );
  const persist = useEffectEvent(save);
  useEffect(() => {
    if (resultsOnly) return;
    const timeout = setTimeout(() => persist(choices), SAVE_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [choices, resultsOnly]);
  const controls = useMegaControls(
    resultsOnly ? savedChoices : choices,
    resultsOnly ? save : setChoices,
  );
  return { ...controls, ...useMegaSpreads(controls) };
}

const STICKY_RANK = 'sticky left-0 z-[1]';
const STICKY_IVS = `sticky sm:left-16 z-[1] ${CandidateLeagueTableCells.STICKY_EDGE_SHADOW}`;
const LEAGUE_DIVIDER = 'border-l border-black/10';
const ROW_DIVIDER = 'max-sm:border-t-2';
const WIDE_ONLY = 'hidden sm:table-cell';
const WIDE_ONLY_COLUMN = 'hidden sm:table-column';
const NARROW_ONLY_LINE = 'block text-xs opacity-70 whitespace-normal sm:hidden';
const STICKY_TOP =
  'max-sm:sticky max-sm:top-14 max-sm:z-10 lg:sticky lg:top-0 lg:z-10';
const STICKY_SECOND_HEADER = 'lg:sticky lg:top-10 lg:z-10';
const STICKY_PINNED_ROW =
  'max-sm:sticky max-sm:top-24 max-sm:z-[5] lg:sticky lg:top-20 lg:z-[5]';
const rankMark = <span className='sm:hidden'>#</span>;
const LEAGUES = [
  {
    key: 'great',
    shortName: 'Great',
    name: 'Great League',
    tint: 'from-blue-400 to-blue-500',
    stripe: 'from-red-500 to-red-600',
  },
  {
    key: 'ultra',
    shortName: 'Ultra',
    name: 'Ultra League',
    tint: 'from-gray-700 to-gray-800',
    stripe: 'from-yellow-500 to-yellow-600',
  },
] as const;

const { Header, Body } = CandidateLeagueTableCells;

const SpreadRow = memo(function SpreadRow({
  spread,
  pinned,
  isEntered,
  rankingMetric,
}: {
  spread: MegaLeagueSpread;
  pinned: boolean;
  isEntered: boolean;
  rankingMetric: RankableMetric;
}) {
  const colors = getPercentColors(spread.averagePercent);
  const cell = pinned
    ? `bg-gray-50 border-b-4 ${STICKY_PINNED_ROW}`
    : `bg-inherit ${ROW_DIVIDER}`;
  const wideCell = `${cell} ${WIDE_ONLY}`;
  const averagePercent = formatPercent(spread.averagePercent);

  return (
    <tr
      className={
        pinned
          ? 'entered-spread text-gray-700'
          : `${colors.background} ${colors.text}${
              isEntered ? ' font-semibold' : ''
            }`
      }
    >
      <Body className={`${STICKY_RANK} ${cell} max-sm:pr-0`}>
        {spread.rank}
      </Body>
      <Body className={`${STICKY_IVS} ${cell} max-sm:pl-1.5`}>
        {ivsKey(spread.ivs)}
        <span className={NARROW_ONLY_LINE}>
          <span className='mr-1 text-[10px] font-normal opacity-70'>avg</span>
          {averagePercent}
        </span>
      </Body>
      <Body className={wideCell}>{averagePercent}</Body>

      {LEAGUES.map(({ key }) => {
        const ranked = spread[key];
        const percent = formatPercent(getMetricPercent(ranked, rankingMetric));

        return (
          <React.Fragment key={key}>
            <Body className={`${cell} ${LEAGUE_DIVIDER} max-sm:px-2`}>
              {rankMark}
              {ranked.rank}
              <span className={NARROW_ONLY_LINE}>
                {ranked.cp} CP
                <br />
                {percent}{' '}
                <span className='whitespace-nowrap'>· L{ranked.level}</span>
              </span>
            </Body>
            <Body className={wideCell}>
              <RankedSpreadLevel {...ranked} />
            </Body>
            <Body className={wideCell}>{ranked.cp}</Body>
            <Body className={wideCell}>{percent}</Body>
          </React.Fragment>
        );
      })}
    </tr>
  );
});

const SortButton: FC<{
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}> = ({ active, onClick, children }) => (
  <button
    type='button'
    aria-pressed={active}
    title='Sort by this rank'
    onClick={onClick}
    className='tracking-wider uppercase rounded focus-visible-ring'
  >
    {children}
    <span aria-hidden className={active ? 'ml-1' : 'ml-1 opacity-40'}>
      ▼
    </span>
  </button>
);

const MegaSpreadsTable: FC<{
  spreads: MegaLeagueSpread[];
  yourSpread: MegaLeagueSpread | undefined;
  rankingMetric: RankableMetric;
  sort: Sort;
  onSort: (sort: Sort) => void;
}> = ({ spreads, yourSpread, rankingMetric, sort, onSort }) => {
  const [scrolledSideways, trackSidewaysScroll] = useScrolledSideways();

  return (
    <section className='league-results w-full mb-8 sm:overflow-clip sm:shadow-md sm:shadow-gray-100 sm:dark:shadow-xl sm:dark:shadow-gray-900 sm:rounded-lg border-y border-gray-200 dark:border-transparent sm:border'>
      <div
        onScroll={trackSidewaysScroll}
        data-scrolled={scrolledSideways || undefined}
        className='mega-table w-full sm:overflow-x-scroll lg:overflow-visible group'
      >
        <table className='w-full border-separate border-spacing-0 sm:min-w-max table-fixed'>
          <colgroup>
            <col className='w-[3.25rem] sm:w-16' />
            <col className='w-[5.5rem] sm:w-24' />
            <col className={`${WIDE_ONLY_COLUMN} w-[4.5rem]`} />
            {LEAGUES.map(({ key }) => (
              <React.Fragment key={key}>
                <col className='sm:w-16' />
                <col className={`${WIDE_ONLY_COLUMN} w-20`} />
                <col className={`${WIDE_ONLY_COLUMN} w-20`} />
                <col className={`${WIDE_ONLY_COLUMN} w-24`} />
              </React.Fragment>
            ))}
          </colgroup>

          <thead>
            <tr>
              <Header
                colSpan={2}
                scope='colgroup'
                widthClass=''
                className={`sticky left-0 z-[1] max-sm:top-14 max-sm:z-10 lg:top-0 lg:z-10 ${CandidateLeagueTableCells.STICKY_EDGE_SHADOW}`}
              >
                <SortButton
                  active={sort === 'combined'}
                  onClick={() => onSort('combined')}
                >
                  Combined
                </SortButton>
              </Header>
              <Header widthClass='' className={`${WIDE_ONLY} ${STICKY_TOP}`} />
              {LEAGUES.map((league) => {
                const tint = `bg-gradient-to-br ${league.tint} [&>span]:text-white`;
                const sortButton = (name: string) => (
                  <SortButton
                    active={sort === league.key}
                    onClick={() => onSort(league.key)}
                  >
                    {name}
                  </SortButton>
                );

                return (
                  <React.Fragment key={league.key}>
                    <Header
                      scope='col'
                      widthClass=''
                      className={`${tint} ${STICKY_TOP} sm:hidden`}
                    >
                      {sortButton(league.shortName)}
                    </Header>
                    <Header
                      colSpan={4}
                      scope='colgroup'
                      widthClass=''
                      className={`${tint} ${WIDE_ONLY} ${STICKY_TOP} relative overflow-hidden`}
                    >
                      {sortButton(league.name)}
                      <span
                        aria-hidden
                        className={`absolute right-10 top-1/2 w-4 h-32 -translate-y-1/2 rotate-45 opacity-90 bg-gradient-to-b ${league.stripe}`}
                      />
                    </Header>
                  </React.Fragment>
                );
              })}
            </tr>

            <tr className='hidden sm:table-row'>
              <Header
                widthClass=''
                className={`${STICKY_RANK} ${STICKY_SECOND_HEADER}`}
              >
                Rank
              </Header>
              <Header
                widthClass=''
                className={`${STICKY_IVS} ${STICKY_SECOND_HEADER}`}
              >
                IVs
              </Header>
              <Header
                widthClass=''
                className={`${WIDE_ONLY} ${STICKY_SECOND_HEADER}`}
              >
                Avg %
              </Header>

              {LEAGUES.map(({ key }) => (
                <React.Fragment key={key}>
                  <Header
                    widthClass=''
                    className={`${LEAGUE_DIVIDER} ${STICKY_SECOND_HEADER}`}
                  >
                    Rank
                  </Header>
                  {['Level', 'CP', '%'].map((label) => (
                    <Header
                      key={label}
                      widthClass=''
                      className={`${WIDE_ONLY} ${STICKY_SECOND_HEADER}`}
                    >
                      {label}
                    </Header>
                  ))}
                </React.Fragment>
              ))}
            </tr>
          </thead>

          <tbody
            className={
              yourSpread
                ? '[&>tr:nth-child(2)>td]:border-t-transparent'
                : undefined
            }
          >
            {yourSpread && (
              <SpreadRow
                spread={yourSpread}
                pinned
                isEntered
                rankingMetric={rankingMetric}
              />
            )}

            {spreads.map((spread) => (
              <SpreadRow
                key={ivsKey(spread.ivs)}
                spread={spread}
                pinned={false}
                isEntered={spread === yourSpread}
                rankingMetric={rankingMetric}
              />
            ))}

            {spreads.length === 0 && (
              <tr>
                <Body colSpan={11} className='whitespace-normal'>
                  No spreads are that close to the highest CP in both leagues.
                </Body>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const MegaPage: FC<Props> = (props) => {
  const {
    availablePokemon,
    pokemon,
    setPokemonId,
    metrics,
    rankingMetric,
    setSelectedMetric,
    levelCap,
    setLevelCap,
    sort,
    setSort,
    ivFloor,
    ivs,
    setIVs,
    yourSpread,
    topSpreads,
    summary,
    cpMargin,
    setCPMargin,
  } = useMegaReference(props);
  const nameInput = useNameInput(pokemon.name);

  return (
    <>
      {!props.resultsOnly && (
        <>
          <section className='flex flex-wrap items-start justify-start w-full px-4 mb-4 sm:px-0'>
            <label className='block w-full mb-2 sm:w-auto sm:mr-6'>
              <span className='text-xs text-gray-500 dark:text-gray-400'>
                <MegaEvolutionIcon className='inline w-3 h-3 mr-1 align-[-1px]' />
                Mega Pokémon
              </span>
              <input
                ref={nameInput}
                type='text'
                list='mega-pokemon-list'
                defaultValue={pokemon.name}
                placeholder='Pokémon Name'
                onChange={(evt) => {
                  const match = findByName(availablePokemon, evt.target.value);
                  if (match) setPokemonId(match.id);
                }}
                onFocus={(evt) => {
                  evt.target.value = '';
                }}
                onBlur={(evt) => {
                  evt.target.value = pokemon.name;
                }}
                className='block w-full mt-1 rounded form-input focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900'
              />

              <PokemonList id='mega-pokemon-list' pokemon={availablePokemon} />
            </label>

            <IVSelector
              ivs={ivs}
              floor={ivFloor}
              onChange={(stat, value) => setIVs({ ...ivs, [stat]: value })}
            />

            <label className='block mb-2 mr-6'>
              <span className='text-xs text-gray-500 dark:text-gray-400'>
                Level Cap
              </span>
              <select
                value={levelCap}
                onChange={(evt) =>
                  setLevelCap(parseInt(evt.target.value, 10) as LevelCapNumber)
                }
                className='block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
              >
                {LEVEL_CAPS.map((cap) => (
                  <option key={cap.level} value={cap.level}>
                    {cap.level} - {cap.description}
                  </option>
                ))}
              </select>
            </label>

            <label className='block mb-2 mr-6'>
              <span className='text-xs text-gray-500 dark:text-gray-400'>
                Rank By
              </span>
              <select
                value={rankingMetric}
                onChange={(evt) =>
                  setSelectedMetric(evt.target.value as RankableMetric)
                }
                className='block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900'
              >
                {metrics.map((metric) => (
                  <option key={metric.key} value={metric.key}>
                    {metric.name}
                  </option>
                ))}
              </select>
            </label>

            <RadioGroup
              value={cpMargin}
              onChange={setCPMargin}
              as='div'
              className='flex flex-wrap items-center justify-start w-full mt-2 sm:mt-1'
            >
              <RadioGroup.Label className='sr-only'>
                How close to the highest CP in both leagues
              </RadioGroup.Label>

              {CP_MARGINS.map((margin) => (
                <RadioGroup.Option
                  key={margin.name}
                  value={margin.value}
                  className='mb-2 mr-2 rounded-lg cursor-pointer last:mr-0 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900'
                >
                  {({ checked }) => (
                    <RadioGroup.Label
                      as='span'
                      className={`block transition-colors border py-1 px-2 text-sm font-semibold hover:text-blue-500 dark:hover:text-blue-300 rounded-lg bg-white dark:bg-gray-800 ${
                        checked
                          ? 'text-blue-500 dark:text-blue-300 border-gray-200 dark:border-gray-700'
                          : 'text-gray-500 dark:text-gray-400 border-gray-100 dark:border-transparent'
                      }`}
                    >
                      {margin.name}
                    </RadioGroup.Label>
                  )}
                </RadioGroup.Option>
              ))}
            </RadioGroup>
          </section>

          <StickySummary
            editLabel='Edit Pokémon and IVs'
            title={
              <>
                <span className='inline-flex mr-2'>
                  <SpeciesTypeIcons types={pokemon.types} />
                </span>
                {pokemon.name}, {ivsKey(ivs)}
              </>
            }
            detail={summary}
          />
        </>
      )}
      <MegaSpreadsTable
        spreads={topSpreads}
        yourSpread={yourSpread}
        rankingMetric={rankingMetric}
        sort={sort}
        onSort={setSort}
      />
    </>
  );
};

export default MegaPage;
