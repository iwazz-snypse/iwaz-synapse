import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { answerWikiQuestion } from '../features/wiki/wikiChatEngine';
import type { WikiChatHistoryMessage } from '../features/wiki/types';
import { initializeWikiRepository } from '../features/wiki/wikiRepository';
import { wikiFixtureContents, wikiFixtureIndex, wikiFixtureSearchIndex } from './wikiFixture';

initializeWikiRepository(wikiFixtureIndex, wikiFixtureContents, wikiFixtureSearchIndex);

const originalFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url.endsWith('/api/wiki-chat') && init?.method === 'POST' && typeof init.body === 'string') {
    const { question, history } = JSON.parse(init.body) as { question: string; history: WikiChatHistoryMessage[] };
    return answerWikiQuestion(question, history, undefined, init.signal ?? undefined).then((answer) => Response.json(answer));
  }
  const payload = url.endsWith('/api/wiki-data?resource=index') ? wikiFixtureIndex
    : url.endsWith('/api/wiki-data?resource=documentContents') ? wikiFixtureContents
      : url.endsWith('/api/wiki-data?resource=searchIndex') ? wikiFixtureSearchIndex
        : null;
  if (payload) return Promise.resolve(new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  return originalFetch(input, init);
}) as typeof fetch;

afterEach(() => cleanup());
