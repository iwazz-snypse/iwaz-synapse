import { describe, expect, it } from 'vitest';
import { wikiRepository } from '../features/wiki/wikiRepository';
import { compactPageItems, filterWikiDocuments, paginateWikiDocuments, selectDocumentsForYear, sortWikiDocuments } from '../features/wiki/wikiSelectors';

describe('wiki repository', () => {
  it('uses the external-board index and valid version relationships', () => {
    expect(wikiRepository.getAllDocuments()).toHaveLength(10);
    expect(wikiRepository.getCurrentDocuments()).toHaveLength(7);
    expect(wikiRepository.versionGroups).toHaveLength(7);
    expect(wikiRepository.validate()).toEqual([]);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2024)).toHaveLength(2);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2025)).toHaveLength(1);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2026)).toHaveLength(7);
    expect(wikiRepository.categories).toEqual(['인사·노무', '장비·인프라', '업무 가이드', 'IT·보안']);
    expect(wikiRepository.versionGroups.every((group) => new Set(wikiRepository.getVersionsByGroup(group.versionGroupId).map((document) => document.category)).size === 1)).toBe(true);
  });

  it('searches metadata and combines query with filters', () => {
    const documents = selectDocumentsForYear(wikiRepository.getAllDocuments(), 2026);
    expect(filterWikiDocuments(documents, { query: '보안', category: '전체', department: '전체 부서' }).every((document) => document.year === 2026)).toBe(true);
    expect(filterWikiDocuments(documents, { query: '주 4.5일제', category: '인사·노무', department: '인사운영' }).map((document) => document.documentId)).toEqual(['RULE-WORKWEEK-2026-1.0']);
    expect(filterWikiDocuments(wikiRepository.getCurrentDocuments(), { query: '법정의무교육', category: '인사·노무', department: '전체 부서' }).map((document) => document.documentId)).toEqual(['HR-LEGAL-TRAINING-2026-2.0']);
    expect(wikiRepository.searchDocuments('  장비  ').some((document) => document.documentId === 'INFRA-ASSET-AUDIT-2026-2.0')).toBe(true);
  });

  it('treats new-hire guidance as an audience filter and paginates after sorting', () => {
    const newHireDocuments = filterWikiDocuments(wikiRepository.getCurrentDocuments(), {
      query: '', category: '전체', department: '전체 부서', audience: 'NEW_HIRE'
    });
    expect(newHireDocuments.map((document) => document.documentId)).toEqual(expect.arrayContaining([
      'WORK-OVERTIME-2026-2.0', 'HR-LEGAL-TRAINING-2026-2.0', 'MANUAL-CALENDAR-2026-1.0'
    ]));
    expect(newHireDocuments.every((document) => document.audiences.includes('NEW_HIRE'))).toBe(true);

    const expanded = Array.from({ length: 23 }, (_, index) => ({
      ...wikiRepository.getCurrentDocuments()[index % 7],
      documentId: `PAGE-${String(index + 1).padStart(2, '0')}`,
      publishedAt: `2026-07-${String(index + 1).padStart(2, '0')}`
    }));
    const sorted = sortWikiDocuments(expanded);
    const page = paginateWikiDocuments(sorted, 2);
    expect(page.items).toHaveLength(10);
    expect(page.rangeStart).toBe(11);
    expect(page.rangeEnd).toBe(20);
    expect(page.totalPages).toBe(3);
    expect(compactPageItems(5, 12)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 12]);
  });

  it('returns ordered versions and safe external source references', () => {
    expect(wikiRepository.getVersionsByGroup('WORK-OVERTIME').map((document) => document.version)).toEqual(['1.0', '1.1', '2.0']);
    expect(wikiRepository.getCurrentVersion('WORK-OVERTIME')?.documentId).toBe('WORK-OVERTIME-2026-2.0');
    expect(wikiRepository.getDocumentById('WORK-OVERTIME-2026-2.0')?.sourceHtmlPath).not.toMatch(/^[A-Z]:/i);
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
