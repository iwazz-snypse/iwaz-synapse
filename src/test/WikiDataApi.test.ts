import { afterEach, describe, expect, it, vi } from 'vitest';
import wikiDataFunction from '../../api/wiki-data';

const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };
const originalBaseUrl = runtime.process?.env?.RAILWAY_API_BASE_URL;
const originalReadKey = runtime.process?.env?.WIKI_READ_KEY;

afterEach(() => {
  vi.unstubAllGlobals();
  if (runtime.process?.env) {
    runtime.process.env.RAILWAY_API_BASE_URL = originalBaseUrl;
    runtime.process.env.WIKI_READ_KEY = originalReadKey;
  }
});

describe('wiki data server proxy', () => {
  it('proxies an allowed resource without exposing the Railway secret', async () => {
    runtime.process!.env!.RAILWAY_API_BASE_URL = 'https://wiki-api.up.railway.app';
    runtime.process!.env!.WIKI_READ_KEY = 'private-read-key';
    const railwayFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.headers).toMatchObject({ 'X-Wiki-Read-Key': 'private-read-key' });
      return Response.json({ dataset: { documentCount: 81 } });
    });
    vi.stubGlobal('fetch', railwayFetch);

    const response = await wikiDataFunction.fetch(new Request('https://iwaz-synapse.vercel.app/api/wiki-data?resource=index'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ dataset: { documentCount: 81 } });
    expect(railwayFetch).toHaveBeenCalledWith(
      'https://wiki-api.up.railway.app/api/v1/wiki/snapshot/index',
      expect.any(Object)
    );
    expect(JSON.stringify([...response.headers])).not.toContain('private-read-key');
  });

  it('rejects unsupported resources and methods', async () => {
    expect((await wikiDataFunction.fetch(new Request('http://localhost/api/wiki-data?resource=other'))).status).toBe(400);
    expect((await wikiDataFunction.fetch(new Request('http://localhost/api/wiki-data?resource=index', { method: 'POST' }))).status).toBe(405);
  });
});
