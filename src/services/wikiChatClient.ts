import { answerWikiQuestion } from '../features/wiki/wikiChatEngine';
import type { WikiChatHistoryMessage, WikiChatResponse } from '../features/wiki/types';

export class WikiChatRequestError extends Error {
  constructor(public readonly kind: 'server' | 'retrieval', message: string) {
    super(message);
  }
}

export async function askWikiChat(
  question: string,
  history: WikiChatHistoryMessage[],
  signal?: AbortSignal
): Promise<WikiChatResponse> {
  if (import.meta.env.DEV) {
    return answerWikiQuestion(question, history, undefined, signal);
  }
  let response: Response;
  try {
    response = await fetch('/api/wiki-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history: history.slice(-8) }),
      signal
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new WikiChatRequestError('server', '답변을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new WikiChatRequestError('server', '답변을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  const payload = await response.json() as WikiChatResponse | { error?: string };
  if (!response.ok || !('answer' in payload)) {
    const errorMessage = 'error' in payload ? payload.error : undefined;
    throw new WikiChatRequestError('server', errorMessage || '답변을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  if (!Array.isArray(payload.sources)) {
    throw new WikiChatRequestError('retrieval', '관련 위키를 확인할 수 없습니다.');
  }
  return payload;
}
