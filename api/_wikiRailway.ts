const resourcePaths = {
  index: 'index',
  documentContents: 'document-contents',
  searchIndex: 'search-index'
} as const;

export type WikiRailwayResource = keyof typeof resourcePaths;

export async function fetchWikiRailwayResource(resource: WikiRailwayResource, signal?: AbortSignal) {
  const env = (globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  }).process?.env ?? {};
  const apiBaseUrl = env.RAILWAY_API_BASE_URL?.replace(/\/$/, '');
  const readKey = env.WIKI_READ_KEY;
  if (!apiBaseUrl || !readKey) throw new Error('Railway wiki connection is not configured.');
  const response = await fetch(`${apiBaseUrl}/api/v1/wiki/snapshot/${resourcePaths[resource]}`, {
    headers: {
      'Accept': 'application/json',
      'X-Wiki-Read-Key': readKey
    },
    signal,
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Railway wiki request failed: ${response.status}`);
  return response;
}
