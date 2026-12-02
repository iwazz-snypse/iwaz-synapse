import { checkWikiKey, wikiJson } from '../../../../../src/server/wikiHttp';
import { readWikiStatus } from '../../../../../src/server/wikiSnapshot';

export async function GET(request: Request) {
  const denied = checkWikiKey(request, 'read');
  if (denied) return denied;
  try {
    const status = await readWikiStatus();
    return status ? wikiJson(status) : wikiJson({ available: false }, 404);
  } catch {
    return wikiJson({ error: 'Wiki snapshot storage is unavailable' }, 503);
  }
}
