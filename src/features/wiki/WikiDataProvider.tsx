import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { initializeWikiRepository, wikiRepository } from './wikiRepository';
import type { WikiDatasetIndex, WikiDocumentContent, WikiLoadStatus, WikiSearchIndex } from './types';

interface WikiDataContextValue {
  repository: typeof wikiRepository;
  status: WikiLoadStatus;
  error: string | null;
  retry: () => void;
}

const WikiDataContext = createContext<WikiDataContextValue | null>(null);

async function loadJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json() as Promise<T>;
}

function wikiResourceUrl(resource: 'index' | 'documentContents' | 'searchIndex') {
  if (!import.meta.env.DEV) return `/api/wiki-data?resource=${resource}`;
  const filename = resource === 'documentContents' ? 'documentContents.json'
    : resource === 'searchIndex' ? 'searchIndex.json'
      : 'index.json';
  return `/wiki-data/${filename}`;
}

export function WikiDataProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WikiLoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError(null);
    Promise.all([
      loadJson<WikiDatasetIndex>(wikiResourceUrl('index'), controller.signal),
      loadJson<Record<string, WikiDocumentContent>>(wikiResourceUrl('documentContents'), controller.signal),
      loadJson<WikiSearchIndex>(wikiResourceUrl('searchIndex'), controller.signal)
    ]).then(([index, contents, searchIndex]) => {
      if (controller.signal.aborted) return;
      initializeWikiRepository(index, contents, searchIndex);
      const validationErrors = wikiRepository.validate();
      if (validationErrors.length) throw new Error(validationErrors.join('\n'));
      setStatus('loaded');
    }).catch((loadError: unknown) => {
      if (controller.signal.aborted) return;
      console.error('Wiki data load failed', loadError);
      setError('위키 데이터를 불러오지 못했습니다. 로컬 인덱스 생성 상태를 확인해 주세요.');
      setStatus('error');
    });
    return () => controller.abort();
  }, [attempt]);

  const value = useMemo(() => ({ repository: wikiRepository, status, error, retry }), [status, error, retry]);
  return <WikiDataContext.Provider value={value}>{children}</WikiDataContext.Provider>;
}

export function useWikiData() {
  const context = useContext(WikiDataContext);
  if (!context) throw new Error('useWikiData must be used inside WikiDataProvider');
  return context;
}
