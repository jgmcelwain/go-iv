export const SEGMENTS = 'target-segments flex gap-0.5 p-[3px]';
export const segmentStyle = (checked: boolean) =>
  `flex items-center justify-center flex-auto min-h-[32px] px-1 text-xs min-[360px]:text-[13px] font-semibold rounded cursor-pointer aria-disabled:cursor-default aria-disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ring-blue-700 dark:ring-blue-300 dark:ring-offset-gray-900 sm:px-3 ${
    checked
      ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
      : 'text-gray-600 hover:bg-white/60 dark:text-gray-300 dark:hover:bg-gray-800'
  }`;
