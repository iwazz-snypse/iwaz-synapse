import { checkWikiKey, wikiJson } from '../../../../../../src/server/wikiHttp';
import { getLegacyWikiResource, readWikiResource } from '../../../../../../src/server/wikiSnapshot';

export async function GET(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  const denied = checkWikiKey(request, 'read');
  if (denied) return denied;
  const resource = getLegacyWikiResource((await params).resource);
  if (!resource) return wikiJson({ error: 'Unsupported wiki resource' }, 404);
  try {
    const data = await readWikiResource(resource);
    return data ? wikiJson(data) : wikiJson({ error: 'Wiki snapshot is not available' }, 404);
  } catch {
    return wikiJson({ error: 'Wiki snapshot storage is unavailable' }, 503);
  }
}
