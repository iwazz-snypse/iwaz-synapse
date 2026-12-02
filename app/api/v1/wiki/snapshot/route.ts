import { checkWikiKey, wikiJson } from '../../../../../src/server/wikiHttp';
import { isWikiSnapshot, saveWikiSnapshot } from '../../../../../src/server/wikiSnapshot';

export const maxDuration = 30;

export async function PUT(request: Request) {
  const denied = checkWikiKey(request, 'ingest');
  if (denied) return denied;
  const body: unknown = await request.json().catch(() => null);
  if (!isWikiSnapshot(body)) return wikiJson({ error: 'Invalid wiki snapshot' }, 400);
  try {
    return wikiJson(await saveWikiSnapshot(body));
  } catch {
    return wikiJson({ error: 'Wiki snapshot storage is unavailable' }, 503);
  }
}
