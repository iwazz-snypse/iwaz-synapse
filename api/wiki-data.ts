import { fetchWikiRailwayResource, type WikiRailwayResource } from './_wikiRailway.js';

const resources = new Set<WikiRailwayResource>(['index', 'documentContents', 'searchIndex']);

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'",
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export default {
  async fetch(request: Request) {
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
    const resource = new URL(request.url).searchParams.get('resource') as WikiRailwayResource | null;
    if (!resource || !resources.has(resource)) return json({ error: 'Unsupported wiki resource' }, 400);
    try {
      const railwayResponse = await fetchWikiRailwayResource(resource, request.signal);
      return new Response(await railwayResponse.arrayBuffer(), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff'
        }
      });
    } catch (error) {
      console.error('Railway wiki proxy failed', error);
      return json({ error: '위키 데이터 서비스에 연결할 수 없습니다.' }, 503);
    }
  }
};
