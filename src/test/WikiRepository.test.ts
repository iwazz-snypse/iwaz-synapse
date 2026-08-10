import { describe, expect, it } from 'vitest';
import { wikiRepository } from '../features/wiki/wikiRepository';
import { filterWikiDocuments, selectDocumentsForYear } from '../features/wiki/wikiSelectors';

describe('wiki repository', () => {
  it('uses the indexed 30 documents and valid version relationships', () => {
    expect(wikiRepository.getAllDocuments()).toHaveLength(30);
    expect(wikiRepository.getCurrentDocuments()).toHaveLength(24);
    expect(wikiRepository.versionGroups).toHaveLength(24);
    expect(wikiRepository.validate()).toEqual([]);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2024)).toHaveLength(10);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2025)).toHaveLength(10);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2026)).toHaveLength(10);
    expect(wikiRepository.categories).toEqual(['사내 공지', '사내 규정', '경영지원', '인프라·장비', '신입사원 안내', '업무 매뉴얼']);
    expect(Object.fromEntries(wikiRepository.categories.map((category) => [category, wikiRepository.getDocumentsByCategory(category).length]))).toEqual({
      '사내 공지': 8,
      '사내 규정': 3,
      '경영지원': 5,
      '인프라·장비': 6,
      '신입사원 안내': 0,
      '업무 매뉴얼': 8
    });
    expect(wikiRepository.versionGroups.every((group) => new Set(wikiRepository.getVersionsByGroup(group.versionGroupId).map((document) => document.category)).size === 1)).toBe(true);
  });

  it('searches metadata and combines query with filters', () => {
    const documents = selectDocumentsForYear(wikiRepository.getAllDocuments(), 2026);
    expect(filterWikiDocuments(documents, { query: '보안', category: '전체', department: '전체 부서' }).every((document) => document.year === 2026)).toBe(true);
    expect(filterWikiDocuments(documents, { query: '주 4.5일제', category: '사내 규정', department: '인재운영팀' }).map((document) => document.documentId)).toEqual(['RULE-WORKWEEK-2026-1.0']);
    expect(filterWikiDocuments(wikiRepository.getCurrentDocuments(), { query: '법정의무교육', category: '경영지원', department: '전체 부서' }).map((document) => document.documentId)).toEqual(['HR-LEGAL-TRAINING-2026-2.0']);
    expect(wikiRepository.searchDocuments('  장비  ').some((document) => document.documentId === 'INFRA-ASSET-AUDIT-2026-2.0')).toBe(true);
  });

  it('returns ordered versions and sanitized HTML paths for deep links', () => {
    expect(wikiRepository.getVersionsByGroup('WORK-OVERTIME').map((document) => document.version)).toEqual(['1.0', '1.1', '2.0']);
    expect(wikiRepository.getCurrentVersion('WORK-OVERTIME')?.documentId).toBe('WORK-OVERTIME-2026-2.0');
    expect(wikiRepository.getDocumentById('WORK-OVERTIME-2026-2.0')?.fileUrl).toContain('/wiki-data/2026/WORK-OVERTIME-2026-2.0_');
    expect(wikiRepository.getDocumentById('WORK-OVERTIME-2026-2.0')?.mimeType).toBe('text/html');
    expect(wikiRepository.getAllDocuments().every((document) => document.content.sections.every((section) => section.blocks.length > 0))).toBe(true);
  });

  it('does not expose prototype disclaimers in document content', () => {
    const contentText = wikiRepository
      .getAllDocuments()
      .flatMap((document) => document.content.sections)
      .flatMap((section) => section.blocks)
      .flatMap((block) => block.type === 'table' ? [...block.columns, ...block.rows.flat()] : [block.text])
      .join(' ');

    expect(contentText).not.toMatch(/프로토타입|가상 예시|sample|mock/i);
    expect(contentText).not.toMatch(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|https?:\/\/|\b(?:\d{1,3}\.){3}\d{1,3}\b/);
  });
});
