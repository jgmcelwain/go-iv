import React, { FC, ReactNode, useMemo, useState } from 'react';

import { League } from '../../data/league';
import { LevelCap } from '../../data/levelCap';
import { Pokemon } from '../../data/pokedex';
import { useCandidate } from '../useCandidate';
import { useSettings } from '../useSettings';
import { usePokedex } from '../usePokedex';
import { createCandidateRankers } from '../../lib/generateRankedSpreads';

import { Context } from '.';

export function useLeagueRankings(league: League) {
  const {
    settings: { level51 },
  } = useSettings();
  const pokedex = usePokedex();
  const { candidate } = useCandidate();
  const { rankers, rankingOptions } = useMemo(() => {
    const rankingOptions = {
      floor: candidate.floor,
      maxCP: league.cp,
      minLevel: candidate.minimumLevel,
      rankingMetric: candidate.rankingMetric,
    };
    const forms = candidate.species.forms.filter((form) =>
      pokedex.byId(form.id),
    );
    const rankers = new Map(
      forms.map((pokemon) => [
        pokemon,
        createCandidateRankers({ ...rankingOptions, pokemon }, level51),
      ]),
    );
    return { rankers, rankingOptions };
  }, [candidate, league.cp, level51, pokedex]);

  const [selection, setSelection] = useState<{
    levelCap: LevelCap;
    species: Pokemon;
    showAll: boolean;
  } | null>(null);
  const active =
    selection && rankers.get(selection.species)?.[selection.levelCap.level]
      ? selection
      : null;

  function setInspectedLevelCap(
    levelCap: LevelCap | null,
    species = candidate.species.defaultForm,
  ) {
    setSelection(
      levelCap
        ? {
            levelCap,
            species,
            showAll: false,
          }
        : null,
    );
  }

  function setShowAllSpreads(showAll: boolean) {
    setSelection((value) => value && { ...value, showAll });
  }

  return {
    rankers,
    rankingOptions,
    inspectedLevelCap: active?.levelCap ?? null,
    inspectedSpecies: active?.species ?? null,
    showAllSpreads: active?.showAll ?? false,
    setInspectedLevelCap,
    setShowAllSpreads,
  };
}

export function useCollapsedState() {
  const [collapsed, setCollapsed] = useState(false);

  const collapse = () => setCollapsed(true);
  const expand = () => setCollapsed(false);
  const toggle = () => setCollapsed((val) => !val);

  return {
    value: collapsed,
    collapse,
    expand,
    toggle,
  };
}

export const Provider: FC<{
  league: League;
  children: ReactNode;
}> = ({ league, children }) => {
  const rankings = useLeagueRankings(league);
  const collapsedState = useCollapsedState();

  return (
    <Context.Provider
      value={{
        league,
        ...rankings,
        collapsed: collapsedState,
      }}
    >
      {children}
    </Context.Provider>
  );
};
