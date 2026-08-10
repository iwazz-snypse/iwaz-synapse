import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { wikiRepository } from './wikiRepository';
import type { WikiLoadStatus } from './types';

interface WikiDataContextValue {
  repository: typeof wikiRepository;
  status: WikiLoadStatus;
  error: string | null;
  retry: () => void;
}

const WikiDataContext = createContext<WikiDataContextValue | null>(null);

export function WikiDataProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WikiLoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError(null);
    Promise.resolve().then(() => {
      if (!active) return;
      const validationErrors = wikiRepository.validate();
      if (validationErrors.length) {
        setError('위키 데이터를 불러오지 못했습니다.');
        setStatus('error');
      } else {
        setStatus('loaded');
      }
    });
    return () => { active = false; };
  }, [attempt]);

  const value = useMemo(() => ({ repository: wikiRepository, status, error, retry }), [status, error, retry]);
  return <WikiDataContext.Provider value={value}>{children}</WikiDataContext.Provider>;
}

export function useWikiData() {
  const context = useContext(WikiDataContext);
  if (!context) throw new Error('useWikiData must be used inside WikiDataProvider');
  return context;
}
