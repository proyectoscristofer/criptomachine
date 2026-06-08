import { createContext, useContext } from 'react';

export const FarmActionBarHostContext = createContext<HTMLElement | null>(null);

export function useFarmActionBarHost(): HTMLElement | null {
  return useContext(FarmActionBarHostContext);
}
