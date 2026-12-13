import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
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

const MegaLinkContext = createContext<{
  megaPath: string | null;
  setMegaPath: (path: string | null) => void;
}>({ megaPath: null, setMegaPath: () => undefined });

const useMegaLink = () => useContext(MegaLinkContext);

export function useOfferMegaLink(path: string | null) {
  const { setMegaPath } = useMegaLink();
  useEffect(() => {
    setMegaPath(path);
    return () => setMegaPath(null);
  }, [path, setMegaPath]);
}

function useMegaLinkState() {
  const [megaPath, setMegaPath] = useState<string | null>(null);
  return { megaPath, setMegaPath };
}

export function MegaLinkProvider({ children }: { children: ReactNode }) {
  const link = useMegaLinkState();
  return (
    <MegaLinkContext.Provider value={link}>{children}</MegaLinkContext.Provider>
  );
}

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

const iconButton =
  'h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:bg-gray-100 dark:[@media(hover:hover)]:hover:bg-gray-700 dark:ring-offset-gray-800';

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

type HeaderProps = { releaseBanner: ReleaseBanner };

function Navigation({ releaseBanner }: HeaderProps) {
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

      <Popover.Panel className='absolute top-full right-0 mt-px w-full max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-b-2xl bg-white dark:bg-gray-800 p-2 shadow-xl sm:right-4 md:right-8 sm:mt-3 sm:w-[23rem] sm:rounded-t-2xl sm:ring-1 sm:ring-black/10 dark:sm:ring-white/10'>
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

export default function AppHeader({ releaseBanner }: HeaderProps) {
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
        <Navigation releaseBanner={releaseBanner} />
      </div>
    </header>
  );
}
