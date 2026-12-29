import Head from 'next/head';
import { useRouter } from 'next/router';
import SpreadCalc from '../components/SpreadCalc';

export default function CalcPage() {
  const router = useRouter();
  return (
    <>
      <Head>
        <title>Spread Calc • GOIV.app</title>
      </Head>
      <SpreadCalc
        saved={router.query.s}
        replace={(s) =>
          void router.replace(
            { pathname: router.pathname, query: { s } },
            undefined,
            { shallow: true, scroll: false },
          )
        }
      />
    </>
  );
}
