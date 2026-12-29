import { NextPageContext } from 'next';
import { useRouter } from 'next/router';
import { parseCookies } from 'nookies';
import type { CachedCandidate } from '../hooks/useCandidate';
import { Provider } from '../hooks/useCandidate/Provider';
import { cacheCandidate } from '../hooks/useCandidate/cacheCandidate';
import Checker from '../components/Checker';

export default function CandidatePage({
  cachedCandidate,
}: {
  cachedCandidate: CachedCandidate | null;
}) {
  const { query } = useRouter();
  return (
    <Provider
      cachedCandidate={cachedCandidate}
      query={query}
      save={cacheCandidate}
    >
      <Checker />
    </Provider>
  );
}

export const getServerSideProps = async (
  ctx: NextPageContext,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<{ props: { cachedCandidate: CachedCandidate | null } }> => {
  try {
    const cookies = parseCookies(ctx);
    const cachedCandidate = JSON.parse(cookies.candidate) as CachedCandidate;

    return { props: { cachedCandidate } };
  } catch (err) {
    return { props: { cachedCandidate: null } };
  }
};
