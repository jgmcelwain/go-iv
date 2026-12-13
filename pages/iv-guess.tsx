import Head from 'next/head';
import { IVGuess } from '../features/iv-guess';

export default function IVGuessPage() {
  return (
    <>
      <Head>
        <title>IV Guess • GOIV.app</title>
      </Head>

      <p className='w-full px-4 sm:px-0 mb-2 text-sm text-gray-700 dark:text-gray-300'>
        This tool is a work-in-progress and should be used for educational
        purposes only. Please don't try to use this in an official tournament!
      </p>

      <IVGuess />
    </>
  );
}
