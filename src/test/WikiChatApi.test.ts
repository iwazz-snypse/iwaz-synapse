// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { POST } from '../../app/api/wiki-chat/route';
import { wikiFixtureContents, wikiFixtureIndex, wikiFixtureSearchIndex } from './wikiFixture';

vi.mock('../server/wikiSnapshot', () => ({
  readWikiSnapshot: async () => ({ index: wikiFixtureIndex, documentContents: wikiFixtureContents, searchIndex: wikiFixtureSearchIndex })
}));
vi.mock('ai', () => ({ generateText: vi.fn(async () => { throw new Error('Gateway unavailable'); }) }));

describe('wiki chat server function', () => {
  it('returns a grounded response without exposing provider credentials', async () => {
    const response = await POST(new Request('http://localhost/api/wiki-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '연차와 연장근무는 그룹웨어에서 어떻게 신청해?', history: [] })
    }));
    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.confidence).toBe('grounded');
    expect(payload.sources[0]).toMatchObject({
      documentId: 'WORK-OVERTIME-2026-2.0',
      version: '2.0',
      status: 'CURRENT',
      department: '인사운영'
    });
    expect(JSON.stringify(payload)).not.toMatch(/AI_GATEWAY_API_KEY|systemInstruction/);
  });

  it('rejects invalid questions', async () => {
    const invalidResponse = await POST(new Request('http://localhost/api/wiki-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '' })
    }));
    expect(invalidResponse.status).toBe(400);
  });
});
