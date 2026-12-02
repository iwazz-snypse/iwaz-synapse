// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../app/api/wiki-data/route';
import { readWikiResource } from '../server/wikiSnapshot';
import { wikiFixtureIndex } from './wikiFixture';

vi.mock('../server/wikiSnapshot', async (importOriginal) => ({
  ...await importOriginal<typeof import('../server/wikiSnapshot')>(),
  readWikiResource: vi.fn()
}));

afterEach(() => vi.resetAllMocks());

describe('wiki data route', () => {
  it('returns the requested snapshot resource with private caching headers', async () => {
    const fixture = wikiFixtureIndex;
    vi.mocked(readWikiResource).mockResolvedValue(fixture);
    const response = await GET(new Request('http://localhost/api/wiki-data?resource=index'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(fixture);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(readWikiResource).toHaveBeenCalledWith('index');
  });

  it('rejects unsupported resources before querying the store', async () => {
    expect((await GET(new Request('http://localhost/api/wiki-data?resource=constructor'))).status).toBe(400);
    expect(readWikiResource).not.toHaveBeenCalled();
  });

  it('returns an unavailable response for a missing or unreachable snapshot', async () => {
    vi.mocked(readWikiResource).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('DB unavailable'));
    const request = new Request('http://localhost/api/wiki-data?resource=index');
    expect((await GET(request)).status).toBe(503);
    expect((await GET(request)).status).toBe(503);
  });
});

describe('wiki snapshot upload', () => {
  it('requires the ingest key before validating the payload', async () => {
    const { PUT } = await import('../../app/api/v1/wiki/snapshot/route');
    const url = 'http://localhost/api/v1/wiki/snapshot';
    vi.stubEnv('WIKI_INGEST_KEY', 'fixture-upload-key');
    try {
      expect((await PUT(new Request(url, { method: 'PUT', body: '{}' }))).status).toBe(401);
      const response = await PUT(new Request(url, {
        method: 'PUT',
        headers: { 'X-Wiki-Ingest-Key': 'fixture-upload-key' },
        body: '{}'
      }));
      expect(response.status).toBe(400);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
