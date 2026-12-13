import { useState } from 'react';
import Link from 'next/link';
import { SparklesIcon, XIcon } from '@heroicons/react/solid';
import { setCookie } from 'nookies';
import { RELEASE_BANNER_VERSION_HIDDEN_COOKIE } from '../data/constants';

export type ReleaseBanner = {
  content: string;
  version: number;
  shown: boolean;
  link?: string;
};

export function useReleaseBanner({ shown, version, content }: ReleaseBanner) {
  const [dismissedVersion, setDismissedVersion] = useState<number>();
  const unread = shown && !!content.trim() && dismissedVersion !== version;

  function dismiss() {
    setDismissedVersion(version);
    setCookie({}, RELEASE_BANNER_VERSION_HIDDEN_COOKIE, String(version), {
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
  }

  return { unread, dismiss };
}

export default function AppReleaseBanner({
  content,
  link,
  onDismiss,
  onFollow,
}: Pick<ReleaseBanner, 'content' | 'link'> & {
  onDismiss: () => void;
  onFollow: () => void;
}) {
  return (
    <aside className='relative mb-2 rounded-lg bg-gray-50 dark:bg-gray-900/50 py-3 pl-3 pr-11'>
      <h2 className='flex items-center gap-3 text-sm font-semibold text-blue-700 dark:text-blue-300'>
        <SparklesIcon className='h-5 w-5' aria-hidden />
        What’s new
      </h2>
      <p className='mt-1 ml-8 text-sm leading-5 text-gray-700 dark:text-gray-200'>
        {link ? (
          <Link
            href={link}
            onClick={onFollow}
            className='rounded hover:text-blue-700 dark:hover:text-blue-300 focus-visible-ring dark:ring-offset-gray-900'
          >
            {content}
          </Link>
        ) : (
          content
        )}
      </p>
      <button
        type='button'
        onClick={onDismiss}
        aria-label='Dismiss release note'
        className='absolute top-0 right-0 flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white focus-visible-ring dark:ring-offset-gray-900'
      >
        <XIcon className='h-4 w-4' aria-hidden />
      </button>
    </aside>
  );
}
