import Head from 'next/head';
import Settings from '../components/Settings';

export default function SettingsPage() {
  return (
    <>
      <Head>
        <title>Settings • GOIV.app</title>
      </Head>
      <Settings />
    </>
  );
}
