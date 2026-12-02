import { createHash, timingSafeEqual } from 'node:crypto';

export function wikiJson(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'",
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export function checkWikiKey(request: Request, operation: 'read' | 'ingest') {
  const key = operation === 'ingest' ? process.env.WIKI_INGEST_KEY : process.env.WIKI_READ_KEY;
  if (!key?.trim()) return wikiJson({ error: 'Wiki access is not configured' }, 503);
  const provided = request.headers.get(`X-Wiki-${operation}-Key`) ?? '';
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(key), hash(provided)) ? null : wikiJson({ error: 'Invalid wiki access key' }, 401);
}
