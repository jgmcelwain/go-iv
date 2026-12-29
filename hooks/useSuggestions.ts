import { useMemo, useEffect, useRef, useState } from 'react';
import { fetchMeta } from '../lib/fetchMeta';

import { LeagueCPCap } from '../data/league';
import { LevelCapNumber } from '../data/levelCap';
import { MOVESETS } from '../data/moves';

import {
  Battler,
  Chasing,
  Meta,
  OPEN_CUP,
  createTargetSearch,
  TARGET_BATCH,
  DEFAULT_LEVEL_CAP,
  RANK_1,
} from '../lib/spreadCalc';

import { RankedSpread } from '../lib/generateRankedSpreads';

const PICKED_CUP_KEY = 'spreadCalcMeta';
function recallCup() {
  try {
    return localStorage.getItem(PICKED_CUP_KEY) ?? OPEN_CUP.cup;
  } catch {
    return OPEN_CUP.cup;
  }
}
function rememberCup(cup: string) {
  try {
    localStorage.setItem(PICKED_CUP_KEY, cup);
  } catch {
    return;
  }
}

const metaRequests = new Map<string, Promise<Meta | null>>();

function loadMeta(cp: LeagueCPCap, cup: string = OPEN_CUP.cup) {
  const url = `/api/meta?cp=${cp}&cup=${cup}`;
  const request =
    metaRequests.get(url) ??
    (process.env.EXPO_OS
      ? fetchMeta(cp, cup)
      : fetch(url).then(async (response) =>
          response.ok ? ((await response.json()) as Meta) : null,
        )
    ).catch(() => null);

  metaRequests.set(url, request);
  void request.then((meta) => {
    if (!meta) metaRequests.delete(url);
  });
  return request;
}

function rememberLast<Args extends unknown[], Result>(
  compute: (...args: Args) => Result,
) {
  let last: { args: Args; result: Result } | undefined;
  return (...args: Args) => {
    if (!last || args.some((arg, index) => arg !== last?.args[index])) {
      last = { args, result: compute(...args) };
    }
    return last.result;
  };
}

const getTargetSearch = rememberLast(createTargetSearch);

export function warmSuggestions(
  me: Battler,
  spreads: readonly RankedSpread[],
  cp: LeagueCPCap,
) {
  void loadMeta(cp, recallCup()).then((meta) => {
    if (!meta) return;
    const search = getTargetSearch(me, spreads, cp, DEFAULT_LEVEL_CAP, RANK_1);
    search(meta.opponents, '');
  });
}

function useMeta(cp: LeagueCPCap, cup: string) {
  const [meta, setMeta] = useState<Meta | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let wanted = true;
    void loadMeta(cp, cup).then((loaded) => {
      if (wanted) setMeta(loaded);
    });

    return () => {
      wanted = false;
    };
  }, [cp, cup, attempt]);

  const retry = () => {
    setMeta(undefined);
    setAttempt(attempt + 1);
  };
  return [meta, retry] as const;
}

function useDiscoveries(
  me: Battler,
  spreads: readonly RankedSpread[],
  cp: LeagueCPCap,
  theirLevelCap: LevelCapNumber,
  cup: string,
  ivPreset: string,
) {
  const [meta, retry] = useMeta(cp, cup);
  const [query, setQuery] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const search = (text: string) => {
    clearTimeout(timer.current);
    const next = text.trim().toLowerCase();
    if (!next) return setQuery('');
    timer.current = setTimeout(() => setQuery(next), 150);
  };
  const [limit, setLimit] = useState(TARGET_BATCH);
  const find = useMemo(
    () => getTargetSearch(me, spreads, cp, theirLevelCap, ivPreset),
    [me, spreads, cp, theirLevelCap, ivPreset],
  );
  const batch = useMemo(
    () => meta && find(meta.opponents, query, limit),
    [meta, find, query, limit],
  );

  return {
    found: batch && batch.found,
    retry,
    cups: meta?.cups ?? [OPEN_CUP],
    search,
    query,
    remaining: batch?.remaining ?? 0,
    showMore: () => setLimit((count) => count + TARGET_BATCH),
  };
}

export const FIND_FILTERS: { key: 'all' | Chasing; name: string }[] = [
  { key: 'all', name: 'All' },
  { key: 'attack', name: 'Breakpoints' },
  { key: 'defense', name: 'Bulkpoints' },
  { key: 'priority', name: 'CAP' },
];

const useShownFinds = () => useState(FIND_FILTERS[0].key);
function usePickedCup(preference?: {
  cup?: string;
  save: (cup: string) => void;
}) {
  const [cup, setCup] = useState(
    () => preference?.cup ?? (preference ? OPEN_CUP.cup : recallCup()),
  );
  const pickCup = (picked: string) => {
    if (preference) preference.save(picked);
    else rememberCup(picked);
    setCup(picked);
  };
  return [cup, pickCup] as const;
}

const usePickedIVPreset = () => useState(RANK_1);
const usePickedLevelCap = () => useState(DEFAULT_LEVEL_CAP);

export const ANY_FAST_MOVE = '';

function usePickedFastMove(fastMoves: readonly string[], recommended = '') {
  return useState(
    fastMoves.includes(recommended) ? recommended : ANY_FAST_MOVE,
  );
}

export function useSuggestions(
  me: Battler,
  spreads: readonly RankedSpread[],
  cp: LeagueCPCap,
  preference?: { cup?: string; save: (cup: string) => void },
) {
  const [shown, show] = useShownFinds();
  const [pickedCup, pickCup] = usePickedCup(preference);

  const [ivPreset, pickIVPreset] = usePickedIVPreset();
  const [theirLevelCap, pickLevelCap] = usePickedLevelCap();
  const { found, retry, cups, search, query, remaining, showMore } =
    useDiscoveries(me, spreads, cp, theirLevelCap, pickedCup, ivPreset);
  const cup = cups.find((known) => known.cup === pickedCup) ?? OPEN_CUP;
  const { fastMoves = [], recommendedMoves = [] } =
    MOVESETS[me.pokemon.id] ?? {};
  const [fastMove, pickFastMove] = usePickedFastMove(
    fastMoves,
    recommendedMoves[0],
  );
  const discoveries = (found ?? [])
    .map((discovery) => ({
      ...discovery,
      found: discovery.found.filter(
        ({ criterion }) =>
          (shown === 'all' || criterion.chasing === shown) &&
          (criterion.chasing !== 'attack' ||
            fastMove === ANY_FAST_MOVE ||
            criterion.move === fastMove),
      ),
    }))
    .filter(({ found }) => query || found.length > 0);

  return {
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
    retry,
    fastMoves,
    fastMove,
    pickFastMove,
    discoveries,
  };
}
