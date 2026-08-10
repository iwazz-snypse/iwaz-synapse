import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { initializeWikiRepository } from '../features/wiki/wikiRepository';
import { wikiFixtureContents, wikiFixtureIndex, wikiFixtureSearchIndex } from './wikiFixture';

initializeWikiRepository(wikiFixtureIndex, wikiFixtureContents, wikiFixtureSearchIndex);

const originalFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  const payload = url.endsWith('/wiki-data/index.json') ? wikiFixtureIndex
    : url.endsWith('/wiki-data/documentContents.json') ? wikiFixtureContents
      : url.endsWith('/wiki-data/searchIndex.json') ? wikiFixtureSearchIndex
        : null;
  if (payload) return Promise.resolve(new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  return originalFetch(input, init);
}) as typeof fetch;

afterEach(() => cleanup());
