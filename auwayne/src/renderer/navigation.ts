import { createContext, useContext } from 'react';

export const NavigationContext = createContext<(page: string) => void>(() => undefined);

export function useNavigate() {
  return useContext(NavigationContext);
}