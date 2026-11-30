import { createContext, useContext, type ReactNode } from 'react';

const FontContext = createContext(false);

export function FontGate({ loaded, children }: { loaded: boolean; children: ReactNode }) {
  return <FontContext.Provider value={loaded}>{children}</FontContext.Provider>;
}

export function useFontsReady() {
  return useContext(FontContext);
}
