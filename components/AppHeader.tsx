import { useState, useSyncExternalStore } from 'react';
import { useMegaLink } from '../hooks/useMegaLink';
import { Popover } from '@headlessui/react';
import { useRouter } from 'next/router';

import pkg from '../package.json';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeftIcon,
  CheckIcon,
  HomeIcon,
  MenuIcon,
  CalculatorIcon,
  CogIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/solid';
import { useTheme } from 'next-themes';
import AppReleaseBanner, {
  ReleaseBanner,
  useReleaseBanner,
} from './AppReleaseBanner';
import MegaEvolutionIcon from './MegaEvolutionIcon';

const pages = [
  {
    route: '/[[...candidate]]',
    href: '/',
    title: 'IV Checker',
    description: 'Check PvP ranks across leagues',
    Icon: HomeIcon,
  },
  {
    route: '/calc',
    href: '/calc',
    title: 'Spread Calc',
    description: 'Find IV spreads that meet stat targets',
    Icon: CalculatorIcon,
  },
  {
    route: '/mega/[[...spread]]',
    href: '/mega',
    title: 'Mega and Primal IVs',
    description: 'Compare Great and Ultra League ranks',
    Icon: MegaEvolutionIcon,
  },
  {
    route: '/settings',
    href: '/settings',
    title: 'Settings',
    description: 'Choose your layout, leagues and stats',
    Icon: CogIcon,
  },
];

const testFlightTappedKey = 'testFlightTapped';

// Other iOS browsers add their own token to Safari's user agent. iPads report
// a Mac, so touch support tells them apart.
function isMobileSafari() {
  const { userAgent, maxTouchPoints } = navigator;

  return (
    /(iPhone|iPad|iPod|Macintosh).* Version\/[\d.]+ (Mobile\/\w+ )?Safari\/[\d.]+$/.test(
      userAgent,
    ) &&
    !/CriOS|FxiOS|EdgiOS/.test(userAgent) &&
    maxTouchPoints > 1
  );
}

const iconButton =
  'h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:bg-gray-100 dark:[@media(hover:hover)]:hover:bg-gray-700 dark:ring-offset-gray-800';

const panel =
  'absolute top-full right-0 mt-px w-full max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-b-2xl bg-white dark:bg-gray-800 p-2 shadow-xl sm:right-4 md:right-8 sm:mt-3 sm:rounded-t-2xl sm:ring-1 sm:ring-black/10 dark:sm:ring-white/10';

function useMenuFocus() {
  const [pointerFocus, setPointerFocus] = useState(false);

  return {
    onPointerDown: () => setPointerFocus(true),
    onPointerCancel: () => setPointerFocus(false),
    onKeyDown: () => setPointerFocus(false),
    onBlur: () => setPointerFocus(false),
    className: `${iconButton} relative flex aria-expanded:bg-gray-100 dark:aria-expanded:bg-gray-700 [-webkit-tap-highlight-color:transparent] ${
      pointerFocus ? 'focus:outline-none' : 'focus-visible-ring'
    }`,
  };
}

function hasTappedTestFlight() {
  try {
    return localStorage.getItem(testFlightTappedKey) !== null;
  } catch {
    return false; // Safari throws when the user blocks all cookies.
  }
}

const subscribe = () => () => undefined;

function useTestFlight(configUrl?: string) {
  // Edge Config can't be read in the browser, so later navigations lose the URL.
  const [url] = useState(configUrl);
  // The server can't detect Safari on iPad, so the icon appears after hydration.
  const mobileSafari = useSyncExternalStore(
    subscribe,
    isMobileSafari,
    () => false,
  );
  const tappedBefore = useSyncExternalStore(
    subscribe,
    hasTappedTestFlight,
    () => true,
  );
  const [tapped, setTapped] = useState(false);

  function markTapped() {
    setTapped(true);
    try {
      localStorage.setItem(testFlightTappedKey, '1');
    } catch {
      // The dot comes back on the next visit.
    }
  }

  return {
    url: mobileSafari ? url : undefined,
    unread: !tappedBefore && !tapped,
    markTapped,
  };
}

function TestFlightPopover({ testFlightUrl }: { testFlightUrl?: string }) {
  const menuFocus = useMenuFocus();
  const { url, unread, markTapped } = useTestFlight(testFlightUrl);
  const { pathname } = useRouter();

  if (!url) return null;

  return (
    <Popover key={pathname}>
      <Popover.Button
        aria-label='Try Riffle, the GOIV.app companion for iOS'
        onClick={markTapped}
        {...menuFocus}
        // The icon's 7px radius plus the 6px gap around it.
        className={`${menuFocus.className} !rounded-[13px]`}
      >
        <Image
          src='/riffle.png'
          alt=''
          width={32}
          height={32}
          className='rounded-[7px] dark:ring-1 dark:ring-white/10'
        />
        {unread && (
          <span
            aria-hidden
            className='absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400 ring-2 ring-white dark:ring-gray-800'
          />
        )}
      </Popover.Button>

      <Popover.Panel className={`${panel} sm:w-80`}>
        <div className='flex items-start gap-3 p-2'>
          <Image
            src='/riffle.png'
            alt=''
            width={56}
            height={56}
            className='shrink-0 rounded-xl dark:ring-1 dark:ring-white/10'
          />
          <div>
            <h2 className='text-sm font-semibold text-gray-900 dark:text-white'>
              Riffle by GOIV.app
            </h2>
            <p className='mt-0.5 text-sm leading-5 text-gray-600 dark:text-gray-300'>
              This site’s companion app reads appraisals on screen to show PvP
              ranks while you play. Help test the public beta!
            </p>
          </div>
        </div>
        <a
          href={url}
          className='mt-2 flex h-11 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 focus-visible-ring dark:ring-offset-gray-800'
        >
          Join on TestFlight
        </a>
        <p className='pt-2 pb-1 text-center text-xs text-gray-600 dark:text-gray-300'>
          Android coming soon!
        </p>
      </Popover.Panel>
    </Popover>
  );
}

type HeaderProps = { releaseBanner: ReleaseBanner; testFlightUrl?: string };

function Navigation({ releaseBanner }: Pick<HeaderProps, 'releaseBanner'>) {
  const menuFocus = useMenuFocus();
  const { unread, dismiss } = useReleaseBanner(releaseBanner);
  const { asPath, pathname } = useRouter();
  const { megaPath } = useMegaLink();
  const { theme, setTheme } = useTheme();
  const dark = theme === 'dark';
  const ThemeIcon = dark ? SunIcon : MoonIcon;

  return (
    <Popover key={pathname} className='-mr-2'>
      <Popover.Button
        aria-label={
          unread ? 'Navigation menu, unread release note' : 'Navigation menu'
        }
        {...menuFocus}
      >
        <MenuIcon className='w-6 h-6' aria-hidden />
        {unread && (
          <span
            aria-hidden
            className='absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400 ring-2 ring-white dark:ring-gray-800'
          />
        )}
      </Popover.Button>

      <Popover.Panel className={`${panel} sm:w-[23rem]`}>
        {({ close }) => (
          <>
            {unread && (
              <AppReleaseBanner
                content={releaseBanner.content}
                link={releaseBanner.link}
                onDismiss={dismiss}
                onFollow={() => {
                  dismiss();
                  close();
                }}
              />
            )}
            <nav aria-label='Main' className='space-y-0.5'>
              {pages.map((page) => {
                const active = page.route === pathname;
                const href =
                  page.href === '/mega' && megaPath ? megaPath : page.href;

                return (
                  <Link
                    key={page.route}
                    href={active ? asPath : href}
                    onClick={() => close()}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-start gap-3 rounded-lg px-3 py-2.5 focus-visible-ring dark:ring-offset-gray-800 ${
                      active
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                        : 'text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <page.Icon
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        active ? '' : 'text-gray-500 dark:text-gray-400'
                      }`}
                      aria-hidden
                    />
                    <span className='grow'>
                      <span className='flex items-center gap-2 text-sm font-semibold'>
                        {page.title}
                        {active && (
                          <CheckIcon className='ml-auto h-4 w-4' aria-hidden />
                        )}
                      </span>
                      <span className='block mt-0.5 text-xs leading-4 text-gray-600 dark:text-gray-300'>
                        {page.description}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className='mt-2 pt-2 border-t border-gray-100 dark:border-gray-700'>
              <button
                onClick={() => setTheme(dark ? 'light' : 'dark')}
                className='flex items-center gap-3 w-full h-11 rounded-lg px-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 focus-visible-ring dark:ring-offset-gray-800'
              >
                <ThemeIcon className='w-5 h-5' aria-hidden />
                Switch to {dark ? 'light' : 'dark'} mode
              </button>
            </div>
          </>
        )}
      </Popover.Panel>
    </Popover>
  );
}

export default function AppHeader({
  releaseBanner,
  testFlightUrl,
}: HeaderProps) {
  const { pathname } = useRouter();
  const current = pages.find((page) => page.route === pathname);
  const ivGuess = pathname === '/iv-guess';
  const home = current?.href === '/';

  return (
    <header className='relative w-full z-40 dark:bg-gray-800 bg-white border-b border-gray-100 dark:border-gray-700'>
      <div className='relative w-full max-w-8xl flex items-center gap-1 px-4 md:px-8 py-2 mx-auto'>
        {home ? (
          <div className='grow flex justify-start items-center space-x-2'>
            <Image
              src='/logo.png'
              alt='GOIV Logo'
              title='GOIV.app'
              width={36}
              height={36}
            />

            <a
              href='https://github.com/jgmcelwain/go-iv/blob/main/CHANGELOG.md'
              target='_blank'
              rel='noreferrer'
              className='text-gray-500 dark:text-gray-400 text-xs focus-visible-ring ring-offset-gray-100 dark:ring-offset-gray-800 rounded'
            >
              v{pkg.version}
            </a>
          </div>
        ) : (
          <>
            <Link
              href='/'
              aria-label='Back to home'
              className={`flex -ml-2 focus-visible-ring ${iconButton}`}
            >
              <ArrowLeftIcon className='w-5 h-5' aria-hidden />
            </Link>
            <h1 className='grow text-lg font-semibold leading-tight text-gray-900 dark:text-white'>
              {ivGuess ? 'IV Guess' : current?.title}
              {ivGuess && (
                <span className='ml-2 text-xs font-normal text-gray-500 dark:text-gray-400'>
                  Beta
                </span>
              )}
            </h1>
          </>
        )}
        <TestFlightPopover testFlightUrl={testFlightUrl} />
        <Navigation releaseBanner={releaseBanner} />
      </div>
    </header>
  );
}
