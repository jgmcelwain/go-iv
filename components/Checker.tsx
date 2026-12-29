import { LEAGUES } from '../data/league';
import { useSettings } from '../hooks/useSettings';
import CandidateLeague from './CandidateLeague';
import CandidateBuilder from './CandidateBuilder';

export default function Checker() {
  return (
    <>
      <CandidateBuilder />
      <LeagueResults />
    </>
  );
}

export function LeagueResults() {
  const { settings } = useSettings();
  return (
    <section
      className={`grid items-start w-full mb-4 sm:mb-8 sm:gap-8 ${
        settings.mobileLayout === 'grid'
          ? 'grid-cols-2 gap-2'
          : 'grid-cols-1 gap-4'
      } ${settings.layout === 'grid' ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}
    >
      {LEAGUES.filter((league) => settings.leagues[league.key] === true)
        .sort(
          (a, b) =>
            settings.leagueOrder.indexOf(a.key) -
            settings.leagueOrder.indexOf(b.key),
        )
        .map((league) => (
          <CandidateLeague key={league.key} league={league} />
        ))}
    </section>
  );
}
