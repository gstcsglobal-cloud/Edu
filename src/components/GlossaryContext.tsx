import { createContext, useContext } from 'react';

/** [[용어]] 를 누르면 부르는 함수 — App 이 바닥 시트를 연다. */
export const GlossaryOpen = createContext<(term: string) => void>(() => {});
export function useOpenTerm(): (term: string) => void { return useContext(GlossaryOpen); }
