import { createContext, useContext } from 'react';
import { downloadFile } from '../utils/downloadFile';

export const Device = createContext({
  typeIcon: (type: string) => `/types/${type}.svg`,
  download: downloadFile,
  copy: (text: string) => navigator.clipboard.writeText(text),
});

export function useDevice() {
  return useContext(Device);
}
