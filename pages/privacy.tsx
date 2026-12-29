import React, { FC, ReactNode } from 'react';
import Head from 'next/head';

const ExternalLink: FC<{ href: string; children: ReactNode }> = ({
  href,
  children,
}) => (
  <a
    href={href}
    rel='noreferrer'
    target='_blank'
    className='text-blue-600 dark:text-blue-400 rounded-sm underline focus-visible-ring ring-offset-gray-50 dark:ring-offset-gray-900'
  >
    {children}
  </a>
);

const Section: FC<{ title: string; children: ReactNode }> = ({
  title,
  children,
}) => (
  <section className='space-y-4'>
    <h2 className='pt-4 text-xl font-title'>{title}</h2>
    {children}
  </section>
);

const PrivacyPage: FC = () => (
  <article className='max-w-2xl px-4 py-6 mx-auto space-y-4 leading-7 break-words'>
    <Head>
      <title>Privacy policy • GOIV.app</title>
    </Head>

    <h1 className='text-3xl font-title'>Privacy policy</h1>
    <p className='text-sm text-gray-500 dark:text-gray-400'>
      Last updated: 29 December 2026
    </p>
    <p>
      GOIV is made by me, Jamie McElwain. There are no accounts or ads, and I
      don’t sell your data. This policy covers the GOIV app and the GOIV.app
      website.
    </p>

    <Section title='The app'>
      <p>
        <strong>Screen scanning.</strong> Live scan starts only when you turn it
        on and approve screen sharing, and you can stop it at any time. GOIV
        reads each frame in memory on your device to find the Pokémon’s name and
        appraisal. Frames are never saved or uploaded, and audio isn’t recorded.
      </p>
      <p>
        <strong>Saved on your device.</strong> GOIV stores your settings, most
        recent Pokémon, IVs and calculator choices locally. I don’t receive
        them. Clearing app data or uninstalling removes them from the device,
        though your phone’s own backups may keep a copy.
      </p>
      <p>
        <strong>What the app connects to.</strong> Each of these receives your
        IP address, as with any internet request:
      </p>
      <ul className='pl-6 space-y-2 list-disc'>
        <li>
          <strong>GOIV.app</strong> (hosted by Vercel): for the list of
          unreleased Pokémon.
        </li>
        <li>
          <strong>Expo</strong>: for app update checks. It receives a random
          installation ID and basic app and platform details.
        </li>
        <li>
          <strong>GitHub</strong>: for PvPoke rankings, only when you use Spread
          Calc suggestions.
        </li>
        <li>
          <strong>Google ML Kit</strong> (Android only): reads text on your
          device. It sends device and app details, an installation ID, and
          performance and usage data to Google for diagnostics and analytics.
        </li>
      </ul>
    </Section>

    <Section title='The website'>
      <p>
        <strong>Cookies and browser storage</strong> remember your settings,
        theme, last Pokémon, calculator choices and dismissed announcements.
        Your browser sends the cookies to the site so pages load with your
        choices; cookies expire after 30 days. You can clear cookies and browser
        storage in your browser at any time.
      </p>
      <p>
        <strong>Hosting and analytics.</strong> Vercel hosts the site and
        receives your IP address, as with any internet request. I use Vercel
        Analytics to see how the site is used. It doesn’t use cookies. It
        records the page address (which can include the Pokémon and IVs you’re
        checking), the site you came from, your approximate location, and your
        browser and device type.
      </p>
    </Section>

    <Section title='Keeping and deleting data'>
      <p>
        I don’t keep a database of users. The providers above keep data under
        their own policies:{' '}
        <ExternalLink href='https://vercel.com/legal/privacy-notice'>
          Vercel
        </ExternalLink>
        , <ExternalLink href='https://expo.dev/privacy'>Expo</ExternalLink>,{' '}
        <ExternalLink href='https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'>
          GitHub
        </ExternalLink>{' '}
        and{' '}
        <ExternalLink href='https://policies.google.com/privacy'>
          Google
        </ExternalLink>
        .
      </p>
      <p>
        To ask about your data or request deletion, email{' '}
        <ExternalLink href='mailto:jmie@hey.com'>jmie@hey.com</ExternalLink>.
      </p>
    </Section>

    <Section title='Changes'>
      <p>I’ll post changes on this page and update the date above.</p>
    </Section>
  </article>
);

export default PrivacyPage;
