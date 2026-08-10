import { describe, expect, it } from 'vitest';
import wikiChatFunction from '../../api/wiki-chat';

describe('wiki chat server function', () => {
  it('returns a grounded response without exposing provider credentials', async () => {
    const response = await wikiChatFunction.fetch(new Request('http://localhost/api/wiki-chat', {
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
      department: '인재운영팀'
    });
    expect(JSON.stringify(payload)).not.toMatch(/AI_GATEWAY_API_KEY|systemInstruction/);
  });

  it('rejects unsupported methods and invalid questions', async () => {
    const getResponse = await wikiChatFunction.fetch(new Request('http://localhost/api/wiki-chat'));
    expect(getResponse.status).toBe(405);
    const invalidResponse = await wikiChatFunction.fetch(new Request('http://localhost/api/wiki-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '' })
    }));
    expect(invalidResponse.status).toBe(400);
  });
});
