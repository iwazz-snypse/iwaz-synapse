import { describe, expect, it } from 'vitest';
import { wikiRepository } from '../features/wiki/wikiRepository';
import { normalizeWikiCategory } from '../features/wiki/wikiCategories';
import { compactPageItems, filterWikiDocuments, paginateWikiDocuments, selectDocumentsForYear, sortWikiDocuments } from '../features/wiki/wikiSelectors';

describe('wiki repository', () => {
  it('reclassifies unknown source labels from document metadata instead of defaulting everything to notices', () => {
    expect(normalizeWikiCategory('인사팀', { title: '급여 지급일 변경 안내', department: '인사운영' })).toBe('인사·복지');
    expect(normalizeWikiCategory('기술지원팀', { title: '사내 VPN 계정 설정 방법', department: 'IT지원' })).toBe('IT·인프라');
    expect(normalizeWikiCategory('지원부서', { title: '법인카드 증빙 및 정산 지침' })).toBe('규정·경영지원');
    expect(normalizeWikiCategory('미분류', { title: '창립기념일 휴무 공지' })).toBe('전사 공지');
  });

  it('prioritizes one-time company notices while retaining persistent specialist documents', () => {
    expect(normalizeWikiCategory('인사·노무', { title: '[공지] 다우오피스 캘린더 외근/출장/회의 일정등록 요청', text: '전 직원 대상 일정 등록 요청이며 사내 규정을 함께 확인합니다.' })).toBe('전사 공지');
    expect(normalizeWikiCategory('복지·행사', { title: '[공지] 사내 행사 일정 안내' })).toBe('전사 공지');
    expect(normalizeWikiCategory('전사 공지', { title: '[공지] 정보보안 정책 변경 안내' })).toBe('IT·인프라');
    expect(normalizeWikiCategory('인사·복지', { title: '[공지] 연차 신청 기준 변경' })).toBe('규정·경영지원');
    expect(normalizeWikiCategory('인사·복지', { title: '하반기 전 직원 워크숍 일정 안내', text: '전 직원 참석 일정과 장소를 공유합니다.' })).toBe('전사 공지');
    expect(normalizeWikiCategory('전사 공지', { title: '[공지] 보안 프로그램 교체 안내', attachmentNames: ['정보보안 정책 및 PCFILTER 설치 매뉴얼.pdf'] })).toBe('IT·인프라');
    expect(normalizeWikiCategory('전사 공지', { title: '[공지] 사내 AI 업무 도구 사용 안내 (Claude Code, Gemini 등)', text: '전 직원이 반복 참조하는 업무 도구 사용 기준입니다.' })).toBe('IT·인프라');
    expect(normalizeWikiCategory('전사 공지', { title: "[공지] DLP 시스템 교체에 따른 'PCFILTER 3.1' 설치 안내", attachmentNames: ['PCFILTER_V3.1_SimpleManual.pdf'] })).toBe('IT·인프라');
  });

  it('uses the external-board index and valid version relationships', () => {
    expect(wikiRepository.getAllDocuments()).toHaveLength(12);
    expect(wikiRepository.getCurrentDocuments()).toHaveLength(9);
    expect(wikiRepository.versionGroups).toHaveLength(9);
    expect(wikiRepository.validate()).toEqual([]);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2024)).toHaveLength(2);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2025)).toHaveLength(1);
    expect(selectDocumentsForYear(wikiRepository.getAllDocuments(), 2026)).toHaveLength(9);
    expect(wikiRepository.categories).toEqual(['전사 공지', '인사·복지', '규정·경영지원', 'IT·인프라', '업무 가이드']);
    expect(wikiRepository.versionGroups.every((group) => new Set(wikiRepository.getVersionsByGroup(group.versionGroupId).map((document) => document.category)).size === 1)).toBe(true);
  });

  it('searches metadata and combines query with filters', () => {
    const documents = selectDocumentsForYear(wikiRepository.getAllDocuments(), 2026);
    expect(filterWikiDocuments(documents, { query: '보안', category: '전체', department: '전체 부서' }).every((document) => document.year === 2026)).toBe(true);
    expect(filterWikiDocuments(documents, { query: '주 4.5일제', category: '규정·경영지원', department: '인사운영' }).map((document) => document.documentId)).toEqual(['RULE-WORKWEEK-2026-1.0']);
    expect(filterWikiDocuments(wikiRepository.getCurrentDocuments(), { query: '법정의무교육', category: '인사·복지', department: '전체 부서' }).map((document) => document.documentId)).toEqual(['HR-LEGAL-TRAINING-2026-2.0']);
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
