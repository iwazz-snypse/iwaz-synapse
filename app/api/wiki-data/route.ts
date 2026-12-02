import { wikiJson } from '../../../src/server/wikiHttp';
import { isWikiResource, readWikiResource } from '../../../src/server/wikiSnapshot';

export const maxDuration = 30;

export async function GET(request: Request) {
  const resource = new URL(request.url).searchParams.get('resource');
  if (!isWikiResource(resource)) return wikiJson({ error: 'Unsupported wiki resource' }, 400);
  try {
    const data = await readWikiResource(resource);
    return data ? wikiJson(data) : wikiJson({ error: '위키 데이터가 준비되지 않았습니다.' }, 503);
  } catch {
    return wikiJson({ error: '위키 데이터 서비스에 연결할 수 없습니다.' }, 503);
  }
}
