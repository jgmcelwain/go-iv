import {
  warmSuggestions,
  useSuggestions,
  ANY_FAST_MOVE,
  FIND_FILTERS,
} from '../hooks/useSuggestions';
import {
  CHASING,
  statChased,
  MAX_SHIELDS,
  Share,
  formatShare,
  exactShare,
  toCount,
  MinimumStat,
  MINIMUM_STATS,
  meetsMinimum,
  DEFAULT_CHOICES,
  STAGES,
  formatStage,
  STAGE_ROWS,
  describeStages,
  Props,
  useSpreadCalc,
  formatStat,
  describeBuild,
  spreadCount,
  describeTarget,
  describeRequirement,
  Target,
  Requirement,
  useOpponentDraft,
  useOpponentSettings,
} from '../hooks/useSpreadCalc';
import {
  getSimLink,
  MAX_TABLE_ROWS,
  NO_IVS,
  useSpreadRows,
} from '../hooks/useSpreadRows';
import React, {
  CSSProperties,
  FC,
  Fragment,
  ReactNode,
  RefObject,
  memo,
  useMemo,
  useRef,
  useEffect,
  useState,
} from 'react';
import { useDevice } from '../hooks/useDevice';
import {
  Dialog,
  Menu,
  Portal,
  RadioGroup,
  Transition,
} from '@headlessui/react';
import {
  CheckIcon,
  DotsVerticalIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from '@heroicons/react/solid';

import { IVFloor } from '../data/ivFloor';
import { LEAGUES, LeagueCPCap } from '../data/league';
import { LEVEL_CAPS, LevelCapNumber } from '../data/levelCap';
import { MOVES, MoveID } from '../data/moves';
import { Pokemon, PokemonIVs } from '../data/pokedex';
import { STATS } from '../data/stat';
import {
  Battler,
  Chasing,
  Criterion,
  CriterionResult,
  Hit,
  canBeShadow,
  TARGET_BATCH,
  NO_STAGES,
  IV_PRESET_NAMES,
  getDefaultHits,
  getMoves,
  isFastMove,
} from '../lib/spreadCalc';

import { RankedSpread } from '../lib/generateRankedSpreads';
import { ivsKey } from '../lib/megaLeagueSpreads';
import { formatValue } from '../utils/formatValue';
import { useSettings } from '../hooks/useSettings';
import { IVFields } from '../components/IVSelector';
import { SEGMENTS, segmentStyle } from '../components/segmentStyles';
import { RankedSpreadLevel } from '../components/RankedSpreadLevel';
import SpeciesTypeIcons from '../components/SpeciesTypeIcons';
import { SpeciesDropdown } from '../features/iv-guess/species-dropdown';

const SIM_HEADING = 'PvPoke';
const TABLE_COLUMNS = [
  { heading: 'Rank', width: 'w-[4.25rem]' },
  { heading: 'IVs', width: 'w-[8.5rem]' },
  { heading: 'Level', width: 'w-[4rem]' },
  { heading: 'CP', width: 'w-[3.75rem]' },
  { heading: 'Attack', width: 'w-[4.75rem]' },
  { heading: 'Defense', width: 'w-[5.5rem]' },
  { heading: 'HP', width: 'w-[3.25rem]' },
  { heading: 'Product', width: 'w-[5.25rem]' },
  { heading: SIM_HEADING, width: 'w-[5rem]' },
];
const STAT_TINT = 'px-1 -mx-1 rounded';
const GREEN =
  'text-green-800 bg-green-100 dark:text-green-200 dark:bg-green-900/60';
const RED = 'text-red-800 bg-red-100 dark:text-red-200 dark:bg-red-900/60';
const REACHED = `${STAT_TINT} ${GREEN}`;
const NOT_REACHED = `${STAT_TINT} ${RED}`;

const CARD =
  'calc-card bg-white border border-gray-200 rounded-lg shadow-md shadow-gray-100 dark:bg-gray-800 dark:border-transparent dark:shadow-xl dark:shadow-gray-900';
const DIALOG_TITLE = 'text-lg font-title';
const HEADING = 'font-title';
const ITEM_TITLE = 'text-sm font-title';
const FIELD_LABEL = 'text-xs text-gray-500 dark:text-gray-400';
const SELECT =
  'block w-full mt-1 rounded form-select focus-ring ring-offset-gray-50 dark:ring-offset-gray-900';

const CHIP =
  'flex items-center py-1 text-sm font-semibold transition-colors border rounded-lg hover:text-blue-500 dark:hover:text-blue-300 focus-visible-ring';
const CHIP_OFF =
  'bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700';
const CHIP_ON =
  'text-blue-600 bg-blue-50 border-blue-300 dark:text-blue-200 dark:bg-blue-900/40 dark:border-blue-400/50';

const ShadowChip: FC<{
  shadow: boolean;
  onChange: (shadow: boolean) => void;
  className: string;
}> = ({ shadow, onChange, className }) => (
  <button
    type='button'
    aria-pressed={shadow}
    onClick={() => onChange(!shadow)}
    className={`px-2 ${CHIP} ${
      shadow ? CHIP_ON : `text-gray-500 dark:text-gray-400 ${CHIP_OFF}`
    } ${className}`}
  >
    {shadow && <CheckIcon className='w-4 h-4 mr-1 -ml-0.5' aria-hidden />}
    Shadow
  </button>
);

const FoldButton: FC<{
  open: boolean;
  onToggle: (open: boolean) => void;
  className: string;
  children: ReactNode;
}> = ({ open, onToggle, className, children }) => (
  <button
    type='button'
    aria-expanded={open}
    onClick={() => onToggle(!open)}
    className={`target-fold pl-2 pr-1 ${CHIP} ${CHIP_OFF} ${
      open
        ? 'text-blue-500 dark:text-blue-300'
        : 'text-gray-500 dark:text-gray-400'
    } ${className}`}
  >
    {children}
    <ChevronDownIcon
      className={`w-4 h-4 ml-1 transition-transform ${
        open ? 'rotate-180' : ''
      }`}
      aria-hidden
    />
  </button>
);

const MOVE_GROUPS = [
  { name: 'Fast', isIn: isFastMove },
  { name: 'Charged', isIn: (move: string) => !isFastMove(move) },
];

const MENU =
  'calc-menu overflow-hidden text-sm bg-white border border-gray-200 rounded-lg shadow-lg focus:outline-none dark:bg-gray-700 dark:border-gray-600';
const menuItem = (active: boolean) =>
  `flex items-center w-full px-3 py-1.5 text-left ${
    active ? 'bg-gray-100 dark:bg-gray-600' : ''
  }`;

const SIM_LINK =
  'inline-flex items-center font-semibold text-blue-600 rounded dark:text-blue-300 hover:underline focus-visible-ring';

const SimLink: FC<{ href: string | null; children: ReactNode }> = ({
  href,
  children,
}) =>
  href ? (
    <a href={href} target='_blank' rel='noreferrer' className={SIM_LINK}>
      {children}
      <ExternalLinkIcon className='w-3.5 h-3.5 ml-1' aria-hidden />
    </a>
  ) : null;

const CARD_BUTTON =
  'p-1.5 text-gray-500 rounded dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900';
const RequirementLine: FC<{
  goal?: ReactNode;
  limit: string;
  stat: string;
  faded?: boolean;
  coveredBy?: string;
}> = ({ goal, limit, stat, faded = false, coveredBy }) => (
  <span
    title={coveredBy}
    className={`block transition-opacity ${
      faded || coveredBy ? 'opacity-50' : ''
    } ${coveredBy ? 'cursor-help' : ''}`}
  >
    {goal && <span className={`block ${FIELD_LABEL}`}>{goal}</span>}
    <span className='block text-sm tabular-nums'>
      <span className='font-semibold'>{limit}</span>{' '}
      <span className={FIELD_LABEL}>{stat}</span>
    </span>
  </span>
);

const TargetCard: FC<{
  name: string;
  title: ReactNode;
  share: Share;
  enabled: boolean;
  highlighted: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onRemove: () => void;
  children: ReactNode;
}> = ({
  name,
  title,
  share,
  enabled,
  highlighted,
  onEdit,
  onToggle,
  onRemove,
  children,
}) => (
  <li
    className={`relative flex transition-shadow ${
      highlighted ? 'ring-2 ring-blue-500' : ''
    } ${
      enabled
        ? CARD
        : 'order-last border border-gray-300 border-dashed rounded-lg dark:border-gray-600'
    }`}
  >
    <button
      type='button'
      onClick={onEdit}
      className={`flex flex-col flex-grow min-w-0 p-3 text-left rounded-lg transition-opacity focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900 ${
        enabled ? '' : 'opacity-50'
      }`}
    >
      <span className='sr-only'>Edit the {name} target</span>
      <span className='flex items-start pr-7'>{title}</span>

      <span className='block mt-1.5 space-y-1.5'>{children}</span>

      {enabled && (
        <span
          title={exactShare(share)}
          className={`pt-1.5 mt-auto cursor-help ${FIELD_LABEL}`}
        >
          {formatShare(share.count, share.total)} of spreads
        </span>
      )}
    </button>

    <Menu as='div' className='absolute top-1.5 right-1.5'>
      <Menu.Button className={CARD_BUTTON}>
        <span className='sr-only'>More for the {name} target</span>
        <DotsVerticalIcon className='w-4 h-4' aria-hidden />
      </Menu.Button>

      <Menu.Items className={`absolute right-0 z-10 mt-1 w-36 ${MENU}`}>
        {[
          { name: 'Edit', act: onEdit },
          { name: enabled ? 'Disable' : 'Enable', act: onToggle },
          { name: 'Remove', act: onRemove },
        ].map(({ name, act }) => (
          <Menu.Item key={name}>
            {({ active }) => (
              <button type='button' onClick={act} className={menuItem(active)}>
                {name}
              </button>
            )}
          </Menu.Item>
        ))}
      </Menu.Items>
    </Menu>
  </li>
);

const OpponentCard: FC<{
  result: CriterionResult;
  requirements: (Target & {
    enabled: boolean;
    coveredBy?: string;
    limit: string;
  })[];
  share: Share;
  enabled: boolean;
  highlighted: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onRemove: () => void;
}> = ({
  result: { opponent, opponentShadow, opponentSpread },
  requirements,
  ...card
}) => (
  <TargetCard
    name={opponent.name}
    title={
      <>
        <SpeciesTypeIcons types={opponent.types} />
        <span className='min-w-0 ml-2 leading-5'>
          <span className={ITEM_TITLE}>
            {opponentShadow && 'Shadow '}
            {opponent.name}
          </span>{' '}
          <span className={`whitespace-nowrap tabular-nums ${FIELD_LABEL}`}>
            {describeBuild(opponentSpread)}
          </span>
          <span className={`block empty:hidden ${FIELD_LABEL}`}>
            {describeStages(requirements[0].criterion.stages)}
          </span>
        </span>
      </>
    }
    {...card}
  >
    {requirements.map(
      ({ index, criterion, result, enabled, coveredBy, limit }) => (
        <RequirementLine
          key={index}
          goal={describeRequirement(criterion, result).goal}
          limit={limit}
          stat={statChased(criterion.chasing)}
          faded={card.enabled && !enabled}
          coveredBy={coveredBy}
        />
      ),
    )}
  </TargetCard>
);

const useLeaving = () => useState<(() => void) | null>(null);

const Sheet: FC<{
  onClose: () => void;
  initialFocus?: RefObject<HTMLButtonElement | null>;
  alignTop?: boolean;
  className: string;
  children: (leaving: (act: () => void) => () => void) => ReactNode;
}> = ({ onClose, initialFocus, alignTop, className, children }) => {
  const [afterLeave, setAfterLeave] = useLeaving();
  const leaving = (act: () => void) => () => setAfterLeave(() => act);
  return (
    <Transition
      show={!afterLeave}
      appear
      as={Fragment}
      afterLeave={() => afterLeave?.()}
    >
      <Dialog
        onClose={leaving(onClose)}
        initialFocus={initialFocus}
        className='relative z-50'
      >
        <Transition.Child
          as={Fragment}
          enter='transition-opacity duration-200 ease-out motion-reduce:transition-none'
          enterFrom='opacity-0'
          enterTo='opacity-100'
          leave='transition-opacity duration-150 ease-in motion-reduce:transition-none'
          leaveFrom='opacity-100'
          leaveTo='opacity-0'
        >
          <div className='fixed inset-0 bg-black/50' aria-hidden />
        </Transition.Child>

        <div
          className={`safe-dialog fixed inset-0 flex justify-center ${
            alignTop
              ? 'items-start pt-[6dvh] pb-2 sm:pt-[10dvh] sm:pb-4'
              : 'items-end sm:items-center sm:p-4'
          }`}
        >
          <Transition.Child
            as={Fragment}
            enter='transition duration-200 ease-out motion-reduce:transition-none'
            enterFrom='opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95'
            enterTo='opacity-100 translate-y-0 sm:scale-100'
            leave='transition duration-150 ease-in motion-reduce:transition-none'
            leaveFrom='opacity-100 translate-y-0 sm:scale-100'
            leaveTo='opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95'
          >
            <Dialog.Panel className={className}>
              {children(leaving)}
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition>
  );
};

const MENU_GAP = 4;
const MENU_ROOM = 240;

function placeBy(button: HTMLElement | null): CSSProperties {
  if (!button) return {};
  const { top, bottom, right } = button.getBoundingClientRect();
  const below = window.innerHeight - bottom;
  const opensUp = below < MENU_ROOM && top > below;
  return {
    right: document.documentElement.clientWidth - right,
    maxHeight: (opensUp ? top : below) - MENU_GAP * 3,
    ...(opensUp
      ? { bottom: window.innerHeight - top + MENU_GAP }
      : { top: bottom + MENU_GAP }),
  };
}

function useSelfOpeningMenuButton() {
  const button = useRef<HTMLButtonElement>(null);
  const hasOpened = useRef(false);
  useEffect(() => {
    if (hasOpened.current) return;
    hasOpened.current = true;
    button.current?.click();
  }, []);
  return button;
}

const SimMenu: FC<{
  cp: LeagueCPCap;
  me: Battler;
  spread: RankedSpread;
  targets: Target[];
}> = ({ cp, me, spread, targets }) => {
  const button = useSelfOpeningMenuButton();

  return (
    <Menu>
      {({ open }) => (
        <>
          <Menu.Button ref={button} className={SIM_LINK}>
            Sim
            <span className='sr-only'> {ivsKey(spread.ivs)} against…</span>
          </Menu.Button>

          {open && (
            <Portal>
              <Menu.Items
                style={placeBy(button.current)}
                className={`fixed z-30 overflow-y-auto ${MENU}`}
              >
                {targets.map(({ index, criterion, result }) => {
                  const href = getSimLink(cp, me, spread, criterion, result);
                  const name = `${result.opponentShadow ? 'Shadow ' : ''}${
                    result.opponent.name
                  }`;

                  return (
                    <Menu.Item key={index} disabled={!href}>
                      {({ active }) =>
                        href ? (
                          <a
                            href={href}
                            target='_blank'
                            rel='noreferrer'
                            className={menuItem(active)}
                          >
                            <SpeciesTypeIcons types={result.opponent.types} />
                            <span className='flex-grow ml-2 mr-3 font-semibold whitespace-nowrap'>
                              {name}{' '}
                              <span
                                className={`font-normal tabular-nums ${FIELD_LABEL}`}
                              >
                                {describeBuild(result.opponentSpread)}
                              </span>
                            </span>
                            <ExternalLinkIcon
                              className='w-4 h-4 text-gray-500 dark:text-gray-400'
                              aria-hidden
                            />
                          </a>
                        ) : (
                          <span className={`${menuItem(false)} ${FIELD_LABEL}`}>
                            {name} isn’t on PvPoke
                          </span>
                        )
                      }
                    </Menu.Item>
                  );
                })}
              </Menu.Items>
            </Portal>
          )}
        </>
      )}
    </Menu>
  );
};

const DialogButtons: FC<{
  saveButton?: RefObject<HTMLButtonElement | null>;
  canSave?: boolean;
  onSave: () => void;
  onRemove?: () => void;
  onClose: () => void;
}> = ({ saveButton, canSave = true, onSave, onRemove, onClose }) => (
  <div className='flex items-center pt-2 gap-x-2'>
    {onRemove && (
      <button
        type='button'
        onClick={onRemove}
        className='px-3 py-2 text-sm font-semibold text-red-600 rounded-lg hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/30 focus-visible-ring ring-offset-white dark:ring-offset-gray-800'
      >
        Remove
      </button>
    )}
    <button
      type='button'
      onClick={onClose}
      className='px-3 py-2 ml-auto text-sm font-semibold rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus-visible-ring ring-offset-white dark:ring-offset-gray-800'
    >
      Cancel
    </button>
    <button
      ref={saveButton}
      type='button'
      disabled={!canSave}
      onClick={onSave}
      className='px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 focus-visible-ring ring-offset-white dark:ring-offset-gray-800'
    >
      Save
    </button>
  </div>
);

const TARGET_LABEL = 'text-xs text-gray-600 dark:text-gray-300';

const ExploreDialog: FC<{
  me: Battler;
  spreads: readonly RankedSpread[];
  cp: LeagueCPCap;
  isTarget: (criterion: Criterion, ivs: PokemonIVs) => boolean;
  onAdd: (criterion: Criterion) => void;
  onRemove: (criterion: Criterion, ivs: PokemonIVs) => void;
  onClose: () => void;
}> = ({ me, spreads, cp, isTarget, onAdd, onRemove, onClose }) => {
  const [justAdded, markJustAdded] = useState<string | null>(null);
  const [settingsOpen, showSettings] = useState(false);
  const doneButton = useDoneButton();
  const {
    shown,
    show,
    ivPreset,
    pickIVPreset,
    theirLevelCap,
    pickLevelCap,
    cups,
    pickCup,
    cup,
    search,
    query,
    remaining,
    showMore,
    found,
    fastMoves,
    fastMove,
    pickFastMove,
    discoveries,
  } = useSuggestions(me, spreads, cp);
  return (
    <Sheet
      onClose={onClose}
      initialFocus={doneButton}
      className='flex flex-col w-full h-[85vh] max-h-full bg-white rounded-t-xl sm:h-[90vh] sm:max-w-4xl sm:rounded-xl dark:bg-gray-800'
    >
      {(leaving) => (
        <>
          <div className='target-controls px-3 py-2 bg-gray-50 border-b border-gray-200 rounded-t-xl sm:px-5 sm:py-3 dark:bg-gray-800 dark:border-gray-700'>
            <div className='flex items-center justify-between'>
              <Dialog.Title className={DIALOG_TITLE}>
                Suggested targets
              </Dialog.Title>
              <button
                ref={doneButton}
                type='button'
                onClick={leaving(onClose)}
                className='px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-800'
              >
                Done
              </button>
            </div>

            <FoldButton
              open={settingsOpen}
              onToggle={showSettings}
              className='justify-between w-full mt-2 text-left sm:hidden'
            >
              <span className='min-w-0 truncate'>
                <span className='sr-only'>Target settings: </span>
                {cup.name} · {ivPreset} · Lv {theirLevelCap}
                {fastMoves.length > 1 &&
                  ` · ${
                    fastMove
                      ? MOVES[fastMove]?.name ?? fastMove
                      : 'Any fast move'
                  }`}
              </span>
            </FoldButton>

            <div
              className={`mt-2 grid-cols-2 gap-2 sm:grid sm:gap-3 ${
                settingsOpen ? 'grid' : 'hidden'
              } ${fastMoves.length > 1 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}
            >
              <label className='block'>
                <span className={TARGET_LABEL}>Meta</span>
                <select
                  value={cup.cup}
                  onChange={(evt) => pickCup(evt.target.value)}
                  className={SELECT}
                >
                  {cups.map(({ cup, name }) => (
                    <option key={cup} value={cup}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className='block'>
                <span className={TARGET_LABEL}>Their IVs</span>
                <select
                  value={ivPreset}
                  onChange={(evt) => pickIVPreset(evt.target.value)}
                  className={SELECT}
                >
                  {IV_PRESET_NAMES.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label className='block'>
                <span className={TARGET_LABEL}>Their level cap</span>
                <select
                  value={theirLevelCap}
                  onChange={(evt) =>
                    pickLevelCap(Number(evt.target.value) as LevelCapNumber)
                  }
                  className={SELECT}
                >
                  {LEVEL_CAPS.map(({ level, name }) => (
                    <option key={level} value={level}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              {fastMoves.length > 1 && (
                <label className='block'>
                  <span className={TARGET_LABEL}>Your fast move</span>
                  <select
                    value={fastMove}
                    onChange={(evt) => pickFastMove(evt.target.value)}
                    className={SELECT}
                  >
                    <option value={ANY_FAST_MOVE}>Any</option>
                    {fastMoves.map((move) => (
                      <option key={move} value={move}>
                        {MOVES[move]?.name ?? move}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className='flex flex-col mt-2 gap-2 sm:flex-row'>
              <RadioGroup value={shown} onChange={show} className={SEGMENTS}>
                <RadioGroup.Label className='sr-only'>
                  Target type
                </RadioGroup.Label>
                {FIND_FILTERS.map(({ key, name }) => (
                  <RadioGroup.Option
                    key={key}
                    value={key}
                    className={({ checked }) => segmentStyle(checked)}
                  >
                    {name}
                  </RadioGroup.Option>
                ))}
              </RadioGroup>
              <input
                type='search'
                aria-label='Search Pokémon'
                placeholder='Search Pokémon...'
                onChange={(evt) => search(evt.target.value)}
                className='w-full min-w-0 !min-h-[40px] py-1.5 sm:flex-1 form-input placeholder:text-gray-600 dark:placeholder:text-gray-300 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-800'
              />
            </div>
          </div>

          {discoveries.length === 0 && (
            <p
              role='status'
              className='flex items-center justify-center flex-grow px-4 text-sm text-center text-gray-600 dark:text-gray-300'
            >
              {found === undefined
                ? 'Loading PvPoke’s rankings…'
                : found === null
                ? 'Couldn’t load PvPoke’s rankings. Try again in a bit.'
                : query
                ? 'No matching Pokémon in these rankings.'
                : 'No thresholds for these Pokémon with the current filters.'}
            </p>
          )}

          <ul
            key={query}
            className='flex-grow px-3 sm:px-5 overflow-y-auto empty:hidden scroll-fade divide-y divide-gray-200 dark:divide-gray-700'
          >
            {discoveries.map(({ opponent, shadow, ivs, level, found }) => (
              <li
                key={`${opponent.id}${shadow ? ' shadow' : ''}`}
                className='py-2 md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:gap-x-6 md:items-center'
              >
                <div className='flex items-center md:flex-wrap md:gap-y-0.5 md:self-start md:mt-1'>
                  <div className='flex items-center gap-2'>
                    <SpeciesTypeIcons types={opponent.types} />
                    <span className={ITEM_TITLE}>
                      {shadow && 'Shadow '}
                      {opponent.name}
                    </span>
                  </div>
                  <span
                    className={`ml-1.5 md:ml-0 md:w-full tabular-nums ${TARGET_LABEL}`}
                  >
                    {describeBuild({ ivs, level })}
                  </span>
                </div>

                {found.length === 0 && (
                  <p className={`mt-1 ${TARGET_LABEL}`}>
                    No thresholds to show with the current filters.
                  </p>
                )}
                {found.flatMap(({ criterion, result, steps }) =>
                  steps.map((step, index) => {
                    const moveName = MOVES[result.move]?.name ?? '';
                    const target = { ...criterion, damage: step.damage };
                    const added = isTarget(target, ivs);
                    const row = `${opponent.id} ${String(shadow)} ${
                      criterion.chasing
                    } ${result.move} ${step.damage}`;
                    const offersRemove = added && justAdded !== row;
                    const { goal, short, limit } = describeTarget(
                      criterion.chasing,
                      step,
                      moveName,
                    );

                    return (
                      <button
                        key={`${criterion.chasing} ${result.move} ${step.damage}`}
                        type='button'
                        onClick={() => {
                          if (added) return onRemove(target, ivs);
                          markJustAdded(row);
                          onAdd(target);
                        }}
                        onMouseLeave={() => markJustAdded(null)}
                        onBlur={() => markJustAdded(null)}
                        className='flex items-center w-[calc(100%+1rem)] min-h-[44px] px-2 py-1 -mx-2 md:col-start-2 text-left rounded-md group hover:bg-gray-100 dark:hover:bg-gray-700/60 focus-visible-ring ring-offset-white dark:ring-offset-gray-800'
                      >
                        <span className='grid flex-1 min-w-0 grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-2 text-sm md:grid-cols-[minmax(0,1fr)_5rem_13rem]'>
                          <span className='sr-only'>{goal}</span>
                          {moveName ? (
                            <>
                              <span aria-hidden className='font-semibold'>
                                {index === 0 && moveName}
                              </span>
                              <span
                                aria-hidden
                                className='tabular-nums text-right md:text-left'
                              >
                                {short}
                              </span>
                            </>
                          ) : (
                            <span
                              aria-hidden
                              className='col-span-2 font-semibold'
                            >
                              {goal}
                            </span>
                          )}
                          <span
                            title={exactShare({
                              count: step.spreadCount,
                              total: spreads.length,
                            })}
                            className={`col-span-2 tabular-nums md:col-span-1 md:text-right ${TARGET_LABEL}`}
                          >
                            {limit} {statChased(criterion.chasing)} •{' '}
                            {formatShare(step.spreadCount, spreads.length)} of
                            spreads
                          </span>
                        </span>
                        {added ? (
                          <>
                            <CheckIcon
                              className={`w-5 h-5 ml-2 text-green-600 dark:text-green-300 ${
                                offersRemove
                                  ? '[@media(hover:hover)]:group-hover:hidden group-focus-visible:hidden'
                                  : ''
                              }`}
                              aria-hidden
                            />
                            <XIcon
                              className={`hidden w-5 h-5 ml-2 text-red-600 dark:text-red-300 ${
                                offersRemove
                                  ? '[@media(hover:hover)]:group-hover:block group-focus-visible:block'
                                  : ''
                              }`}
                              aria-hidden
                            />
                            <span className='sr-only'>Added. Remove</span>
                          </>
                        ) : (
                          <PlusIcon
                            className='w-5 h-5 ml-2 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-300'
                            aria-hidden
                          />
                        )}
                      </button>
                    );
                  }),
                )}
              </li>
            ))}
            {remaining > 0 && (
              <li className='py-3'>
                <button
                  type='button'
                  onClick={showMore}
                  className='w-full py-2 text-sm font-semibold text-blue-600 rounded dark:text-blue-300 focus-visible-ring'
                >
                  Show {Math.min(remaining, TARGET_BATCH)} more
                </button>
              </li>
            )}
          </ul>
        </>
      )}
    </Sheet>
  );
};

function useMinimumDraft(initial: MinimumStat) {
  const [draft, setDraft] = useState(initial);
  return {
    draft,
    change: (changes: Partial<MinimumStat>) =>
      setDraft({ ...draft, ...changes }),
  };
}

const MinimumDialog: FC<{
  initial: MinimumStat;
  spreads: readonly RankedSpread[];
  onSave: (minimum: MinimumStat) => void;
  onRemove?: () => void;
  onClose: () => void;
}> = ({ initial, spreads, onSave, onRemove, onClose }) => {
  const { draft, change } = useMinimumDraft(initial);
  const canSave = draft.atLeast > 0;

  return (
    <Sheet
      onClose={onClose}
      className='w-full max-h-full p-4 space-y-4 overflow-y-auto bg-white fields-inset rounded-t-xl sm:max-w-sm sm:rounded-xl dark:bg-gray-800'
    >
      {(leaving) => (
        <>
          <Dialog.Title className={DIALOG_TITLE}>Minimum stat</Dialog.Title>

          <div className='grid grid-cols-2 gap-2'>
            <label className='block'>
              <span className={FIELD_LABEL}>Stat</span>
              <select
                data-autofocus
                value={draft.stat}
                onChange={(evt) => {
                  const stat = evt.target.value as MinimumStat['stat'];
                  change({
                    stat,
                    atLeast: Math.floor(spreads[0]?.stats[stat].value ?? 100),
                  });
                }}
                className={SELECT}
              >
                {MINIMUM_STATS.map(({ key, name }) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label className='block'>
              <span className={FIELD_LABEL}>At least</span>
              <input
                type='number'
                inputMode='decimal'
                min={0}
                step='any'
                value={Number.isNaN(draft.atLeast) ? '' : draft.atLeast}
                onChange={(evt) =>
                  change({ atLeast: evt.target.valueAsNumber })
                }
                className='block w-full mt-1 rounded form-input focus-ring ring-offset-white dark:ring-offset-gray-800'
              />
            </label>
          </div>

          <p className={FIELD_LABEL}>
            {canSave ? spreads.filter(meetsMinimum(draft)).length : 0} of{' '}
            {spreadCount(spreads.length)} reach this.
          </p>

          <DialogButtons
            canSave={canSave}
            onSave={leaving(() => onSave(draft))}
            onRemove={onRemove && leaving(onRemove)}
            onClose={leaving(onClose)}
          />
        </>
      )}
    </Sheet>
  );
};

function useCopy() {
  const { copy } = useDevice();
  const [outcome, setOutcome] = useState<'copied' | 'failed' | null>(null);

  return {
    outcome,
    copy: (text: string) =>
      void copy(text)
        .then(
          () => setOutcome('copied'),
          () => setOutcome('failed'),
        )
        .then(() => setTimeout(() => setOutcome(null), 2000)),
  };
}

const CopyCustomGroup: FC<{ group: string }> = ({ group }) => {
  const { outcome, copy } = useCopy();

  return (
    <button
      type='button'
      onClick={() => copy(group)}
      className='px-3 py-1.5 ml-auto text-sm font-semibold border border-gray-200 rounded hover:text-blue-500 dark:border-gray-700 dark:hover:text-blue-300 focus-visible-ring ring-offset-white dark:ring-offset-gray-800'
    >
      {outcome === 'copied'
        ? 'Copied'
        : outcome === 'failed'
        ? 'Couldn’t copy'
        : 'Copy PvPoke custom group'}
    </button>
  );
};

function useDoneButton() {
  return useRef<HTMLButtonElement>(null);
}

const COUNT_INPUT =
  'w-14 px-2 text-center rounded form-input focus-ring ring-offset-white dark:ring-offset-gray-800';

const HitsEditor: FC<{
  opponent: Pokemon;
  moves: MoveID[];
  hits: Hit[];
  shielded: number;
  onChange: (changes: Pick<Criterion, 'hits' | 'shielded'>) => void;
}> = ({ opponent, moves, hits, shielded, onChange }) => {
  const setHit = (index: number, hit: Hit | null) =>
    onChange({
      hits: [
        ...hits.slice(0, index),
        ...(hit ? [hit] : []),
        ...hits.slice(index + 1),
      ],
    });

  return (
    <div className='mt-3 space-y-2'>
      <span className={TARGET_LABEL}>{opponent.name}&apos;s attacks</span>

      {hits.map((hit, index) => (
        <div key={index} className='flex items-center gap-2'>
          <input
            type='number'
            inputMode='numeric'
            min={0}
            placeholder='0'
            aria-label={`How many ${MOVES[hit.move]?.name ?? 'attacks'}`}
            value={hit.count || ''}
            onChange={(evt) =>
              setHit(index, { ...hit, count: toCount(evt.target.value) })
            }
            className={COUNT_INPUT}
          />
          <select
            aria-label='Attack'
            value={hit.move}
            onChange={(evt) =>
              setHit(index, { ...hit, move: evt.target.value })
            }
            className='flex-grow min-w-0 rounded form-select focus-ring ring-offset-white dark:ring-offset-gray-800'
          >
            {MOVE_GROUPS.map(({ name, isIn }) => (
              <optgroup key={name} label={name}>
                {moves.filter(isIn).map((move) => (
                  <option key={move} value={move}>
                    {MOVES[move].name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type='button'
            onClick={() => setHit(index, null)}
            className={CARD_BUTTON}
          >
            <span className='sr-only'>
              Remove {MOVES[hit.move]?.name ?? 'attack'}
            </span>
            <XIcon className='w-4 h-4' aria-hidden />
          </button>
        </div>
      ))}

      <button
        type='button'
        onClick={() => setHit(hits.length, { move: moves[0], count: 1 })}
        className={`${SIM_LINK} text-sm`}
      >
        <PlusIcon className='w-4 h-4 mr-1' aria-hidden />
        Add attack
      </button>

      <label className='flex items-center text-sm gap-2'>
        <input
          type='number'
          inputMode='numeric'
          min={0}
          max={MAX_SHIELDS}
          placeholder='0'
          value={shielded || ''}
          onChange={(evt) =>
            onChange({
              shielded: Math.min(MAX_SHIELDS, toCount(evt.target.value)),
            })
          }
          className={COUNT_INPUT}
        />
        shields used
      </label>
    </div>
  );
};

const RequirementEditor: FC<{
  criterion: Criterion;
  result: CriterionResult;
  total: number;
  me: Battler;
  onChange: (changes: Partial<Criterion>) => void;
  onRemove?: () => void;
}> = ({ criterion, result, total, me, onChange, onRemove }) => {
  const { opponent, opponentShadow, target } = result;
  const attacking = criterion.chasing === 'attack';
  const options = result.options.some(
    (option) => option.damage === target.damage,
  )
    ? result.options
    : [...result.options, target];

  const damageGoal = attacking || criterion.chasing === 'defense';
  return (
    <>
      <div className={damageGoal ? 'grid min-[360px]:grid-cols-2 gap-2' : ''}>
        <label>
          <span className={TARGET_LABEL}>Goal</span>
          <select
            className={`${SELECT} text-sm`}
            value={criterion.chasing}
            onChange={(evt) => {
              const chasing = evt.target.value as Chasing;
              onChange({
                chasing,
                move:
                  chasing === 'priority'
                    ? ''
                    : getMoves(
                        chasing === 'attack'
                          ? me
                          : { pokemon: opponent, shadow: opponentShadow },
                      )[0],
                damage: null,
                ...(chasing === 'survive' &&
                  !criterion.hits?.length && {
                    hits: getDefaultHits(opponent),
                  }),
              });
            }}
          >
            {CHASING.map(({ key, name }) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {damageGoal && (
          <label className='block'>
            <span className={TARGET_LABEL}>
              {attacking ? 'Your move' : `${opponent.name}’s move`}
            </span>
            <select
              className={`${SELECT} text-sm`}
              value={result.move}
              onChange={(evt) =>
                onChange({ move: evt.target.value, damage: null })
              }
            >
              {MOVE_GROUPS.map(({ name, isIn }) => (
                <optgroup key={name} label={name}>
                  {result.moves.filter(isIn).map((move) => (
                    <option key={move} value={move}>
                      {MOVES[move].name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
      </div>
      {criterion.chasing === 'survive' && (
        <HitsEditor
          opponent={opponent}
          moves={result.moves}
          hits={criterion.hits ?? []}
          shielded={criterion.shielded ?? 0}
          onChange={onChange}
        />
      )}
      <fieldset className='min-w-0 mt-4'>
        <legend className='text-sm font-semibold'>
          {damageGoal ? `Damage per ${MOVES[result.move].name}` : 'Target'}
        </legend>
        {options.map((option) => {
          const { short, limit } = describeTarget(
            criterion.chasing,
            option,
            '',
          );
          const chosen = option.damage === target.damage;
          return (
            <label
              key={option.damage}
              className={`flex items-center gap-3 px-3 py-2.5 mt-2 text-sm rounded-lg border tabular-nums ${
                options.length > 1 ? 'cursor-pointer' : ''
              } ${chosen ? CHIP_ON : CHIP_OFF + ' hover:border-blue-400'}`}
            >
              {options.length > 1 && (
                <input
                  type='radio'
                  name='damage'
                  checked={chosen}
                  onChange={() => onChange({ damage: option.damage })}
                  className='w-4 h-4 shrink-0 accent-blue-600'
                />
              )}
              <span>
                <strong className='font-semibold'>
                  {damageGoal
                    ? attacking
                      ? `${option.damage}+ damage`
                      : `${option.damage} or less`
                    : short}
                </strong>
                <span className={`block ${TARGET_LABEL}`}>
                  {statChased(criterion.chasing)} {limit}
                </span>
              </span>
              <span className='ml-auto text-right'>
                {formatShare(option.spreadCount, total)}
                <span className={`block ${TARGET_LABEL}`}>
                  {spreadCount(option.spreadCount)}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      {onRemove && (
        <button
          type='button'
          onClick={onRemove}
          className='mt-1 min-h-[40px] text-sm font-semibold text-red-600 rounded dark:text-red-300 focus-visible-ring ring-offset-white dark:ring-offset-gray-800'
        >
          Remove requirement
        </button>
      )}
    </>
  );
};

const OpponentForm: FC<{
  requirements: Requirement[];
  open: number;
  total: number;
  matches: number;
  me: Battler;
  cp: LeagueCPCap;
  onOpen: (index: number) => void;
  onChange: (index: number, changes: Partial<Criterion>) => void;
  onChangeAll: (toChanges: (draft: Criterion) => Partial<Criterion>) => void;
  onAdd: (criterion: Criterion) => void;
  onRemoveRequirement: (index: number) => void;
  onSave: () => void;
  onRemove?: () => void;
  onClose: () => void;
}> = ({
  requirements,
  open,
  total,
  matches,
  me,
  cp,
  onOpen,
  onChange,
  onChangeAll,
  onAdd,
  onRemoveRequirement,
  onSave,
  onRemove,
  onClose,
}) => {
  const doneButton = useDoneButton();
  const { settings } = useSettings();
  const {
    first,
    opponent,
    opponentSpread,
    ivPresets,
    presetInUse,
    stages,
    stageCount,
    changeStages,
    changeLevelCap,
  } = useOpponentSettings(requirements, cp, onChangeAll);
  const sides = [
    { name: me.pokemon.name, side: 'You' },
    { name: opponent.name, side: 'Them' },
  ];
  return (
    <Sheet
      onClose={onClose}
      initialFocus={doneButton}
      alignTop
      className='target-controls opponent-fields w-full max-h-full px-4 pt-4 overflow-y-auto scroll-pb-20 bg-white rounded-xl sm:px-5 sm:pt-5 max-w-lg dark:bg-gray-800'
    >
      {(leaving) => (
        <>
          <Dialog.Title className={DIALOG_TITLE}>Opponent</Dialog.Title>
          <div className='mt-3 [&>label>span]:sr-only'>
            <SpeciesDropdown
              label='Pokémon'
              listId='pokemon-list'
              value={opponent}
              onChange={(pokemon) =>
                onChangeAll((draft) => ({
                  opponent: pokemon.id,
                  shadow: false,
                  ivs: null,
                  damage: null,
                  ...(draft.chasing === 'survive' && {
                    hits: getDefaultHits(pokemon),
                  }),
                }))
              }
            />
          </div>
          {canBeShadow(opponent) && (
            <ShadowChip
              shadow={first.shadow}
              onChange={(shadow) =>
                onChangeAll(() => ({ shadow, damage: null }))
              }
              className='mt-2 ring-offset-white dark:ring-offset-gray-800'
            />
          )}

          <details className='group open:pb-4'>
            <summary
              className={`flex gap-2 items-center cursor-pointer min-h-[40px] focus-visible-ring rounded ${TARGET_LABEL}`}
            >
              {[
                STATS.map(({ key }) => opponentSpread.ivs[key]).join('/'),
                presetInUse?.name,
                `Level ${opponentSpread.level}`,
              ]
                .filter(Boolean)
                .join(', ')}
              <span className='ml-auto whitespace-nowrap font-semibold text-blue-600 dark:text-blue-300'>
                Edit IVs
              </span>
              <ChevronDownIcon
                className='w-4 h-4 shrink-0 group-open:rotate-180'
                aria-hidden
              />
            </summary>
            <div
              className={`grid gap-1.5 sm:gap-2 items-end ${
                settings.useLegacyIVDropdowns
                  ? 'grid-cols-4'
                  : 'grid-cols-3 min-[460px]:grid-cols-4'
              }`}
            >
              <IVFields
                ivs={opponentSpread.ivs}
                floor={0}
                onChange={(stat, value) =>
                  onChangeAll(() => ({
                    ivs: { ...opponentSpread.ivs, [stat]: value },
                    damage: null,
                  }))
                }
              />
              <label className='block'>
                <span className={TARGET_LABEL}>Level cap</span>
                <select
                  value={first.levelCap}
                  onChange={(evt) =>
                    changeLevelCap(Number(evt.target.value) as LevelCapNumber)
                  }
                  className={SELECT}
                >
                  {LEVEL_CAPS.map(({ level }) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div
              role='group'
              aria-label='IV presets'
              className={`${SEGMENTS} mt-2 max-[359px]:grid max-[359px]:grid-cols-2`}
            >
              {ivPresets.map((preset) => {
                const active =
                  ivsKey(preset.ivs) === ivsKey(opponentSpread.ivs);
                return (
                  <button
                    key={preset.name}
                    type='button'
                    aria-pressed={active}
                    onClick={() =>
                      onChangeAll(() => ({ ivs: preset.ivs, damage: null }))
                    }
                    className={segmentStyle(active)}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </details>
          <details className='group open:pb-4'>
            <summary
              className={`flex items-center gap-2 min-h-[40px] cursor-pointer focus-visible-ring rounded ${TARGET_LABEL}`}
            >
              <span className='mr-auto'>Stat changes</span>
              <span className='font-semibold text-blue-600 dark:text-blue-300 group-open:hidden'>
                {stageCount ? `${stageCount} active` : 'None'}
              </span>
              <ChevronDownIcon
                className='w-4 h-4 shrink-0 group-open:rotate-180'
                aria-hidden
              />
            </summary>
            <div className='grid grid-cols-[auto_repeat(2,minmax(0,1fr))] items-center gap-x-3 gap-y-1.5 text-sm'>
              <button
                type='button'
                disabled={!stageCount}
                onClick={() => changeStages(NO_STAGES)}
                className={`${SIM_LINK} text-xs disabled:invisible min-h-[32px]`}
              >
                Reset
              </button>
              {sides.map(({ name, side }) => (
                <span
                  key={side}
                  className='self-end text-center text-xs font-semibold break-words'
                >
                  {name}{' '}
                  <span className='block font-normal text-gray-500 dark:text-gray-400 sm:inline'>
                    ({side})
                  </span>
                </span>
              ))}
              {STAGE_ROWS.map(({ name, keys }) => (
                <Fragment key={name}>
                  <span className={TARGET_LABEL}>{name}</span>
                  {keys.map((key, index) => {
                    const stage = stages[key];
                    return (
                      <select
                        key={key}
                        aria-label={`${sides[index].name} (${sides[index].side}) ${name}`}
                        value={stage}
                        onChange={(event) =>
                          changeStages({
                            ...stages,
                            [key]: Number(event.target.value),
                          })
                        }
                        className={`form-select w-full min-w-0 px-7 text-center font-semibold tabular-nums focus-ring ring-offset-white dark:ring-offset-gray-800 ${
                          stage > 0
                            ? '!text-green-700 dark:!text-green-300'
                            : stage < 0
                            ? '!text-red-700 dark:!text-red-300'
                            : '!text-gray-500 dark:!text-gray-400'
                        }`}
                      >
                        {STAGES.map((value) => (
                          <option
                            key={value}
                            value={value}
                            className='text-gray-900 dark:text-gray-100'
                          >
                            {formatStage(value)}
                          </option>
                        ))}
                      </select>
                    );
                  })}
                </Fragment>
              ))}
            </div>
          </details>
          <div className='divide-y divide-gray-200 border-t border-gray-200 dark:divide-gray-700 dark:border-gray-700'>
            {requirements.map(({ criterion, result }, index) => (
              <div
                key={index}
                className={requirements.length === 1 ? 'pt-3' : ''}
              >
                {requirements.length > 1 && (
                  <button
                    type='button'
                    aria-expanded={open === index}
                    onClick={() => onOpen(open === index ? -1 : index)}
                    className='flex items-center justify-between gap-2 w-full py-3 text-left text-sm font-semibold rounded focus-visible-ring'
                  >
                    {open === index ? (
                      <span className='text-blue-600 dark:text-blue-300'>
                        Requirement {index + 1}
                      </span>
                    ) : (
                      <span>
                        {describeRequirement(criterion, result).goal}
                        <span
                          className={`block mt-1 font-normal tabular-nums ${TARGET_LABEL}`}
                        >
                          {statChased(criterion.chasing)}{' '}
                          {describeRequirement(criterion, result).limit}
                        </span>
                      </span>
                    )}
                    <ChevronDownIcon
                      className={`w-5 h-5 shrink-0 text-gray-500 dark:text-gray-400 ${
                        open === index ? 'rotate-180' : ''
                      }`}
                      aria-hidden
                    />
                  </button>
                )}
                {index === open && (
                  <RequirementEditor
                    criterion={criterion}
                    result={result}
                    total={total}
                    me={me}
                    onChange={(changes) => onChange(index, changes)}
                    onRemove={
                      requirements.length > 1
                        ? () => onRemoveRequirement(index)
                        : undefined
                    }
                  />
                )}
              </div>
            ))}
          </div>
          <div className='flex flex-wrap justify-between items-center py-1 gap-x-3'>
            <button
              type='button'
              onClick={() =>
                onAdd({
                  ...DEFAULT_CHOICES.criteria[0],
                  opponent: first.opponent,
                  shadow: first.shadow,
                  ivs: first.ivs,
                  levelCap: first.levelCap,
                  stages: first.stages,
                  move: getMoves(me)[0],
                })
              }
              className={`${SIM_LINK} min-h-[40px] text-sm whitespace-nowrap`}
            >
              <PlusIcon className='w-4 h-4 mr-1' aria-hidden />
              Add requirement
            </button>
            {onRemove && (
              <button
                type='button'
                onClick={leaving(onRemove)}
                className='min-h-[40px] text-sm font-semibold text-red-600 dark:text-red-300 rounded focus-visible-ring'
              >
                Remove opponent
              </button>
            )}
          </div>

          <div className='calc-actions sticky bottom-0 flex flex-wrap items-center justify-between px-4 pt-1 pb-3 -mx-4 border-t border-gray-200 bg-white sm:px-5 sm:-mx-5 dark:bg-gray-800 dark:border-gray-700'>
            {requirements.length > 1 && (
              <p
                aria-live='polite'
                title={exactShare({ count: matches, total })}
                className='pt-2 text-sm tabular-nums'
              >
                <strong>{matches.toLocaleString('en-US')}</strong>{' '}
                {formatShare(matches, total)}
                <span className={`block ${TARGET_LABEL}`}>
                  {requirements.length === 2
                    ? 'Meet both requirements'
                    : `Meet all ${requirements.length} requirements`}
                </span>
              </p>
            )}
            <div className='ml-auto'>
              <DialogButtons
                saveButton={doneButton}
                onSave={leaving(onSave)}
                onClose={leaving(onClose)}
              />
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
};

const OpponentDialog: FC<{
  initial: Criterion[];
  me: Battler;
  spreads: readonly RankedSpread[];
  cp: LeagueCPCap;
  onSave: (criteria: Criterion[]) => void;
  onRemove?: () => void;
  onClose: () => void;
}> = ({ initial, me, spreads, cp, onSave, onRemove, onClose }) => {
  const {
    drafts,
    requirements,
    open,
    setOpen,
    change,
    changeAll,
    add,
    remove,
  } = useOpponentDraft(initial, me, spreads, cp);

  return requirements.length > 0 && requirements.length === drafts.length ? (
    <OpponentForm
      requirements={requirements}
      open={open}
      total={spreads.length}
      matches={
        requirements.length === 1
          ? requirements[0].result.target.spreadCount
          : spreads.filter((spread) =>
              requirements.every(({ result }) => result.meets(spread)),
            ).length
      }
      me={me}
      cp={cp}
      onOpen={setOpen}
      onChange={change}
      onChangeAll={changeAll}
      onAdd={add}
      onRemoveRequirement={remove}
      onSave={() => onSave(drafts)}
      onRemove={onRemove}
      onClose={onClose}
    />
  ) : null;
};

const SpreadCells: FC<{
  spread: RankedSpread;
  reached?: Partial<Record<MinimumStat['stat'], boolean>>;
  children: ReactNode;
}> = ({ spread, reached, children }) => (
  <>
    <td className='pr-4'>
      <RankedSpreadLevel level={spread.level} />
    </td>
    <td className='pr-4'>{spread.cp}</td>
    {MINIMUM_STATS.map(({ key }) => {
      const isReached = reached?.[key];
      return (
        <td key={key} className='pr-4'>
          <span
            className={
              isReached === undefined ? '' : isReached ? REACHED : NOT_REACHED
            }
          >
            {key === 'sta'
              ? spread.stats.sta.value
              : formatStat(spread.stats[key].value)}
            {isReached !== undefined && (
              <span className='sr-only'>
                {isReached ? ' reaches your targets' : ' misses a target'}
              </span>
            )}
          </span>
        </td>
      );
    })}
    <td className='pr-4'>
      {formatValue(spread.product.percentOfMax, 2, { style: 'percent' })}
    </td>
    {children}
  </>
);

type SimCellProps = {
  cp: LeagueCPCap;
  me: Battler;
  spread: RankedSpread;
  targets: Target[];
};

const useAsked = () => useState(false);

const SimChoice: FC<SimCellProps> = (props) => {
  const [asked, ask] = useAsked();

  return asked ? (
    <SimMenu {...props} />
  ) : (
    <button
      type='button'
      aria-haspopup='menu'
      onClick={() => ask(true)}
      className={SIM_LINK}
    >
      Sim
      <span className='sr-only'> {ivsKey(props.spread.ivs)} against…</span>
    </button>
  );
};

const SimCell: FC<SimCellProps> = ({ cp, me, spread, targets }) => (
  <td className='pr-4'>
    {targets.length === 1 ? (
      <SimLink
        href={getSimLink(
          cp,
          me,
          spread,
          targets[0].criterion,
          targets[0].result,
        )}
      >
        Sim
      </SimLink>
    ) : (
      targets.length > 1 && (
        <SimChoice cp={cp} me={me} spread={spread} targets={targets} />
      )
    )}
  </td>
);

const sameTargets = (before: Target[], after: Target[]) =>
  before.length === after.length &&
  before.every(
    ({ criterion, result }, index) =>
      criterion === after[index].criterion && result === after[index].result,
  );

const sameSims = (
  before: Omit<SimCellProps, 'spread'>,
  after: Omit<SimCellProps, 'spread'>,
) =>
  before.cp === after.cp &&
  before.me === after.me &&
  sameTargets(before.targets, after.targets);

const SpreadRow = memo<SimCellProps & { rowIndex?: number; striped: boolean }>(
  function SpreadRow({ cp, me, spread, targets, rowIndex, striped }) {
    return (
      <tr
        aria-rowindex={rowIndex}
        className={striped ? 'bg-gray-50 dark:bg-gray-700/30' : undefined}
      >
        <td className='py-1 pl-2 pr-4'>{spread.rank}</td>
        <td className='pr-4'>{ivsKey(spread.ivs)}</td>
        <SpreadCells spread={spread}>
          <SimCell cp={cp} me={me} spread={spread} targets={targets} />
        </SpreadCells>
      </tr>
    );
  },
  (before, after) =>
    before.spread === after.spread &&
    before.rowIndex === after.rowIndex &&
    before.striped === after.striped &&
    sameSims(before, after),
);

type SpreadRowsProps = Omit<SimCellProps, 'spread'> & {
  spreads: readonly RankedSpread[];
  hidden: RankedSpread[];
  firstRowIndex?: number;
};

const OVERSCAN = 16;

// The table scrolls inside its panel on desktop and with the page on mobile.
function useSpreadWindow(count: number) {
  const body = useRef<HTMLTableSectionElement>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [view, setView] = useState({
    start: 0,
    end: MAX_TABLE_ROWS,
    height: 28,
  });

  useEffect(() => {
    const rows = body.current;
    const panel = rows?.closest('table')?.parentElement;
    if (!rows || !panel || count <= MAX_TABLE_ROWS) return;

    const measure = () => {
      // The first result shares a half-pixel border with the IV check row.
      const row = rows.querySelector(
        'tr:not([aria-hidden]) + tr:not([aria-hidden])',
      );
      if (!row) return;
      const height = row.getBoundingClientRect().height;
      if (!height) return;
      const top = rows.getBoundingClientRect().top;
      const box = panel.getBoundingClientRect();
      const first = Math.floor((Math.max(0, box.top) - top) / height);
      const last = Math.ceil(
        (Math.min(window.innerHeight, box.bottom) - top) / height,
      );
      const start = Math.max(
        0,
        Math.min(first - OVERSCAN, count - 2 * OVERSCAN),
      );
      const end = Math.min(
        count,
        Math.max(last + OVERSCAN, start + 2 * OVERSCAN),
      );

      setView((prev) =>
        prev.start === start && prev.end === end && prev.height === height
          ? prev
          : { start, end, height },
      );
    };

    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    panel.addEventListener('scroll', measure);
    window.addEventListener('scroll', measure);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      panel.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [count]);

  const start = count <= MAX_TABLE_ROWS ? 0 : Math.min(view.start, count - 1);
  const end = count <= MAX_TABLE_ROWS ? count : Math.min(view.end, count);
  return { body, start, end, height: view.height, focused, setFocused };
}

function RowGap({ height }: { height: number }) {
  if (!height) return null;
  return (
    <tr aria-hidden>
      <td colSpan={TABLE_COLUMNS.length} style={{ height, padding: 0 }} />
    </tr>
  );
}

const SpreadRows = memo<SpreadRowsProps>(
  function SpreadRows({ spreads, hidden, firstRowIndex, ...sims }) {
    const visible = useMemo(() => {
      if (!hidden.length) return spreads;
      return spreads.filter((spread) => !hidden.includes(spread));
    }, [spreads, hidden]);
    const { body, start, end, height, focused, setFocused } = useSpreadWindow(
      firstRowIndex ? visible.length : 0,
    );
    const rows: ReactNode[] = [];
    let next = 0;
    for (let i = 0; i < visible.length; i++) {
      // Tab can move faster than scroll events, including when entering from either end.
      const keepForTab =
        sims.targets.length > 0 &&
        (i === 0 ||
          i === visible.length - 1 ||
          (focused !== null && Math.abs(i - focused) <= 1));
      if (firstRowIndex && (i < start || i >= end) && !keepForTab) continue;
      if (i > next)
        rows.push(<RowGap key={next} height={(i - next) * height} />);
      const spread = visible[i];
      rows.push(
        <SpreadRow
          key={ivsKey(spread.ivs)}
          spread={spread}
          rowIndex={firstRowIndex && firstRowIndex + i}
          striped={i % 2 === 1}
          {...sims}
        />,
      );
      next = i + 1;
    }

    return (
      <tbody
        ref={body}
        onFocus={(event) => {
          const row = event.target.closest('tr');
          const index = row?.getAttribute('aria-rowindex');
          if (firstRowIndex && index) setFocused(Number(index) - firstRowIndex);
        }}
      >
        {rows}
        <RowGap height={(visible.length - next) * height} />
      </tbody>
    );
  },
  (before, after) =>
    before.spreads === after.spreads &&
    before.firstRowIndex === after.firstRowIndex &&
    before.hidden.length === after.hidden.length &&
    before.hidden.every((spread, i) => spread === after.hidden[i]) &&
    sameSims(before, after),
);

type SpreadTableProps = {
  cp: LeagueCPCap;
  me: Battler;
  spreads: readonly RankedSpread[];
  matching: readonly RankedSpread[];
  active: Target[];
  minimums: MinimumStat[];
  simTargets: Target[];
  targetCount: number;
};

function SpreadTable(props: SpreadTableProps) {
  const { cp, me, spreads, matching, simTargets, targetCount } = props;
  const { checks, setCheck, listed, hiddenFromList, isCapped, showAllSpreads } =
    useSpreadRows(props);
  const [renderAll, setRenderAll] = useState(false);
  const resultCount = listed.length - hiddenFromList.length;
  const windowed = resultCount > MAX_TABLE_ROWS && !renderAll;
  return (
    <>
      <div className='flex items-baseline pb-2 mb-2 border-b border-gray-100 dark:border-gray-700'>
        <h2 className={HEADING}>{spreadCount(matching.length)}</h2>
        <span className={`ml-1.5 ${FIELD_LABEL}`}>
          of {spreads.length}{' '}
          {targetCount === 0
            ? 'with no targets switched on'
            : targetCount === 1
            ? 'hit this target'
            : `hit all ${targetCount} targets`}
        </span>
        {resultCount > MAX_TABLE_ROWS && (
          <button
            type='button'
            className={`ml-auto text-xs ${SIM_LINK}`}
            aria-pressed={renderAll}
            onClick={() => setRenderAll(!renderAll)}
          >
            Load all rows for Find and screen readers
          </button>
        )}
      </div>

      {matching.length === 0 && (
        <p className='mb-2 text-sm'>
          No spread hits every target at once. Lower one of them.
        </p>
      )}

      <div className='calc-table relative px-4 -mx-4 overflow-x-auto lg:overflow-y-auto lg:max-h-[60vh] lg:scroll-fade lg:[--scroll-fade-top-size:0px]'>
        <table
          aria-rowcount={windowed ? 1 + checks.length + resultCount : undefined}
          className='w-full min-w-[44.25rem] text-sm text-left table-fixed tabular-nums whitespace-nowrap'
        >
          <thead>
            <tr aria-rowindex={windowed ? 1 : undefined}>
              {TABLE_COLUMNS.map(({ heading, width }) => (
                <th
                  key={heading}
                  scope='col'
                  className={`py-1 pr-4 bg-white first:pl-2 dark:bg-gray-800 lg:sticky lg:top-0 lg:z-[1] ${width}`}
                >
                  {heading !== SIM_HEADING || simTargets.length > 0
                    ? heading
                    : null}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {checks.map(({ typed, ivs, spread, reached }, index) => (
              <tr
                key={index}
                aria-rowindex={windowed ? index + 2 : undefined}
                className='border-b border-white bg-blue-50 dark:border-gray-800 dark:bg-blue-900/40'
              >
                <td className='py-1 pl-2 pr-4'>{spread?.rank ?? '–'}</td>
                <td className='pr-4'>
                  <span
                    role='group'
                    aria-label='Check a spread by its IVs'
                    className='relative inline-flex items-center gap-0.5 w-28 h-[1.625rem] align-middle [contain:layout_size] focus-within:z-[2]'
                  >
                    {MINIMUM_STATS.map(({ key, name }) => (
                      <input
                        key={key}
                        type='text'
                        inputMode='numeric'
                        maxLength={2}
                        aria-label={`${name} IV`}
                        placeholder={{ atk: 'Atk', def: 'Def', sta: 'HP' }[key]}
                        value={typed[key]}
                        onChange={(evt) =>
                          setCheck(index, { [key]: evt.target.value })
                        }
                        className='w-7 px-0 py-0.5 text-sm text-center rounded form-input placeholder:text-xs focus-ring focus:relative focus:z-[2] ring-offset-white dark:ring-offset-gray-800'
                      />
                    ))}
                    <button
                      type='button'
                      onClick={() => setCheck(index, null)}
                      className={`p-0.5 ml-0.5 text-gray-500 rounded dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 focus-visible-ring focus-visible:relative focus-visible:z-[2] ${
                        typed === NO_IVS ? 'invisible' : ''
                      }`}
                    >
                      <span className='sr-only'>
                        Remove {ivs ?? 'this check'}
                      </span>
                      <XIcon className='w-4 h-4' aria-hidden />
                    </button>
                  </span>
                </td>
                {spread ? (
                  <SpreadCells spread={spread} reached={reached}>
                    <SimCell
                      cp={cp}
                      me={me}
                      spread={spread}
                      targets={simTargets}
                    />
                  </SpreadCells>
                ) : (
                  <td colSpan={7} className={`pr-4 ${FIELD_LABEL}`}>
                    {ivs && `${ivs} isn't possible with this IV floor`}
                  </td>
                )}
              </tr>
            ))}
          </tbody>

          <SpreadRows
            cp={cp}
            me={me}
            spreads={listed}
            hidden={hiddenFromList}
            firstRowIndex={windowed ? checks.length + 2 : undefined}
            targets={simTargets}
          />
          {isCapped && (
            <tbody>
              <tr>
                <td colSpan={TABLE_COLUMNS.length} className='pt-2 pl-2'>
                  <button
                    type='button'
                    onClick={() => {
                      setRenderAll(false);
                      showAllSpreads();
                    }}
                    className={SIM_LINK}
                  >
                    Show all {matching.length}
                  </button>
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </>
  );
}

const SpreadCalcPage: FC<Props & { resultsOnly?: boolean }> = (props) => {
  const {
    me,
    cp,
    cap,
    floor,
    floors,
    spreads,
    simTargets,
    matching,
    active,
    minimums,
    showsAllSetup,
    showAllSetup,
    needs,
    pointedAt,
    pointAt,
    opponentCards,
    minimumCards,
    targetCount,
    editingMinimum,
    editMinimum,
    setMinimum,
    customGroup,
    changeSetup,
    editing,
    edit,
    addCriterion,
    exploring,
    explore,
    close,
    isTarget,
    addTarget,
    removeTarget,
    saveGroup,
    removeGroup,
  } = useSpreadCalc(props);

  const dialogs = (
    <>
      {editing && editing.criteria.length > 0 && (
        <OpponentDialog
          initial={editing.criteria}
          me={me}
          spreads={spreads}
          cp={cp}
          onSave={(criteria) => saveGroup(editing.indices, criteria)}
          onRemove={
            'isNew' in editing ? undefined : () => removeGroup(editing.indices)
          }
          onClose={close}
        />
      )}

      {exploring && (
        <ExploreDialog
          me={me}
          spreads={spreads}
          cp={cp}
          isTarget={isTarget}
          onAdd={addTarget}
          onRemove={removeTarget}
          onClose={close}
        />
      )}

      {editingMinimum && (
        <MinimumDialog
          initial={editingMinimum.minimum}
          spreads={spreads}
          onSave={(minimum) => setMinimum(editingMinimum.index, minimum)}
          onRemove={
            'isNew' in editingMinimum
              ? undefined
              : () => setMinimum(editingMinimum.index, null)
          }
          onClose={close}
        />
      )}
    </>
  );
  return (
    <>
      <div className='w-full px-4 pb-8 space-y-6 sm:px-0'>
        {!props.resultsOnly && (
          <>
            <section className='grid items-start grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-4'>
              <div>
                <SpeciesDropdown
                  label='Your Pokémon'
                  value={me.pokemon}
                  onChange={(pokemon) =>
                    changeSetup({
                      pokemon: pokemon.id,
                      shadow: false,
                      floor: 0,
                    })
                  }
                />
              </div>

              <label className='block'>
                <span className={FIELD_LABEL}>League</span>
                <select
                  value={cp}
                  onChange={(evt) =>
                    changeSetup({ cp: Number(evt.target.value) as LeagueCPCap })
                  }
                  className={SELECT}
                >
                  {LEAGUES.map((league) => (
                    <option key={league.key} value={league.cp}>
                      {league.name}
                    </option>
                  ))}
                </select>
              </label>

              <div
                className={`flex flex-wrap col-span-2 gap-2 md:col-span-4 md:order-last ${
                  canBeShadow(me.pokemon) ? '' : 'md:hidden'
                }`}
              >
                {canBeShadow(me.pokemon) && (
                  <ShadowChip
                    shadow={me.shadow}
                    onChange={(shadow) => changeSetup({ shadow })}
                    className='ring-offset-gray-50 dark:ring-offset-gray-900'
                  />
                )}
                <FoldButton
                  open={showsAllSetup}
                  onToggle={showAllSetup}
                  className='md:hidden ring-offset-gray-50 dark:ring-offset-gray-900'
                >
                  Level cap {cap} · IV floor {floor}
                </FoldButton>
              </div>
              <div
                className={`col-span-2 grid-cols-2 gap-4 md:contents ${
                  showsAllSetup ? 'grid' : 'hidden'
                }`}
              >
                <label className='block'>
                  <span className={FIELD_LABEL}>Level Cap</span>
                  <select
                    value={cap}
                    onChange={(evt) =>
                      changeSetup({
                        cap: Number(evt.target.value) as LevelCapNumber,
                      })
                    }
                    className={SELECT}
                  >
                    {LEVEL_CAPS.map((levelCap) => (
                      <option key={levelCap.level} value={levelCap.level}>
                        {levelCap.level} - {levelCap.description}
                      </option>
                    ))}
                  </select>
                </label>

                <label className='block'>
                  <span className={FIELD_LABEL}>IV Floor</span>
                  <select
                    value={floor}
                    onChange={(evt) =>
                      changeSetup({
                        floor: Number(evt.target.value) as IVFloor,
                      })
                    }
                    className={SELECT}
                  >
                    {floors.map(({ value, name }) => (
                      <option key={value} value={value}>
                        {name === null ? value : `${value} - ${name}`}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            <section>
              <ul className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                {opponentCards.map((card) => (
                  <OpponentCard
                    key={card.key}
                    result={card.result}
                    requirements={card.requirements}
                    share={card.share}
                    enabled={card.enabled}
                    highlighted={card.key === pointedAt}
                    onEdit={() => edit(card.indices)}
                    onToggle={card.toggle}
                    onRemove={card.remove}
                  />
                ))}
                {minimumCards.map((target) => (
                  <TargetCard
                    key={target.key}
                    name={`minimum ${target.name}`}
                    title={
                      <span className={`leading-5 ${ITEM_TITLE}`}>
                        Minimum {target.name}
                      </span>
                    }
                    share={target.share}
                    enabled={target.enabled}
                    highlighted={target.key === pointedAt}
                    onEdit={() => editMinimum(target.index)}
                    onToggle={target.toggle}
                    onRemove={target.remove}
                  >
                    <RequirementLine
                      limit={target.limit}
                      stat={target.name}
                      coveredBy={target.coveredBy}
                    />
                  </TargetCard>
                ))}
                <li className='flex flex-col order-last gap-2'>
                  {[
                    {
                      name: 'Add opposing Pokémon',
                      Icon: PlusIcon,
                      add: addCriterion,
                    },
                    {
                      name: 'Add minimum stat',
                      Icon: PlusIcon,
                      add: () => editMinimum('new'),
                    },
                    {
                      name: 'Suggest targets',
                      Icon: SearchIcon,
                      add: explore,
                      getReady: () => warmSuggestions(me, spreads, cp),
                    },
                  ].map(({ name, Icon, add, getReady }) => (
                    <button
                      key={name}
                      type='button'
                      onClick={add}
                      onPointerEnter={getReady}
                      onFocus={getReady}
                      className='flex items-center justify-center flex-grow w-full p-2 text-sm font-semibold text-gray-500 border-2 border-gray-300 border-dashed rounded-lg dark:text-gray-400 dark:border-gray-700 hover:text-blue-500 dark:hover:text-blue-300 focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900'
                    >
                      <Icon className='w-5 h-5 mr-1' aria-hidden />
                      {name}
                    </button>
                  ))}
                </li>
              </ul>

              {needs.length > 0 && (
                <p className='relative flex flex-wrap items-baseline mt-3 text-sm gap-x-3 tabular-nums'>
                  <span className='sr-only'>Needs</span>
                  {needs.map(({ name, limit, card }) => (
                    <span
                      key={name}
                      onMouseEnter={() => pointAt(card)}
                      onMouseLeave={() => pointAt(null)}
                      className='cursor-default'
                    >
                      <span className={FIELD_LABEL}>{name}</span>{' '}
                      <span className='font-semibold'>{limit}</span>
                    </span>
                  ))}
                </p>
              )}
            </section>
          </>
        )}
        <section className={`${CARD} p-4 fields-inset`}>
          <SpreadTable
            cp={cp}
            me={me}
            spreads={spreads}
            matching={matching}
            active={active}
            minimums={minimums}
            simTargets={simTargets}
            targetCount={targetCount}
          />
          {customGroup && matching.length > 0 && (
            <div className='flex pt-3 mt-3 border-t border-gray-100 dark:border-gray-700'>
              <CopyCustomGroup group={customGroup} />
            </div>
          )}
        </section>
      </div>

      {dialogs}
    </>
  );
};

export default SpreadCalcPage;
