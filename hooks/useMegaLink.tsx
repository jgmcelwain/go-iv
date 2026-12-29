import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

const MegaLinkContext = createContext<{
  megaPath: string | null;
  setMegaPath: (path: string | null) => void;
}>({ megaPath: null, setMegaPath: () => undefined });

export const useMegaLink = () => useContext(MegaLinkContext);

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
