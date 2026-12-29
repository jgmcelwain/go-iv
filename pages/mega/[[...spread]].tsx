import { NextPageContext } from 'next';
import Head from 'next/head';
import { parseCookies, setCookie } from 'nookies';
import { useRouter } from 'next/router';
import Mega, { Choices } from '../../components/Mega';

const CHOICES_COOKIE = 'megaChoices';

function save(choices: Choices) {
  setCookie({}, CHOICES_COOKIE, JSON.stringify(choices), {
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
}

export default function MegaPage({ savedChoices }: { savedChoices: Choices }) {
  const { query } = useRouter();
  return (
    <>
      <Head>
        <title>Mega and Primal IVs • GOIV.app</title>
      </Head>
      <Mega
        savedChoices={savedChoices}
        spread={query.spread as string[] | undefined}
        save={save}
      />
    </>
  );
}

export const getServerSideProps = (
  ctx: NextPageContext,
): { props: { savedChoices: Choices } } => {
  try {
    const saved: unknown = JSON.parse(parseCookies(ctx)[CHOICES_COOKIE]);
    const savedChoices: Choices = {};
    for (const [key, value] of Object.entries(saved as object)) {
      if (typeof value === 'string') savedChoices[key] = value;
    }
    return { props: { savedChoices } };
  } catch (err) {
    return { props: { savedChoices: {} } };
  }
};
