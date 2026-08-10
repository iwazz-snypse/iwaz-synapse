import type { WikiAudience, WikiDocument, WikiVersionGroup } from './types.js';

export const WIKI_PAGE_SIZE = 10;

const normalize = (value: string) => value.trim().toLocaleLowerCase('ko-KR');
const contentBlockText = (block: WikiDocument['content']['sections'][number]['blocks'][number]) => block.type === 'table'
  ? [...block.columns, ...block.rows.flat()].join(' ')
  : block.text;

export function selectCurrentDocuments(documents: WikiDocument[], versionGroups: WikiVersionGroup[]) {
  const currentIds = new Set(versionGroups.map((group) => group.currentId));
  return documents.filter((document) => currentIds.has(document.documentId) || (document.independent && document.status === 'CURRENT'));
}

export function selectDocumentsForYear(documents: WikiDocument[], year: number | 'ALL') {
  return year === 'ALL' ? documents : documents.filter((document) => document.year === year);
}

export function searchWikiDocuments(documents: WikiDocument[], query: string) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return documents;
  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  return documents.filter((document) => {
    const searchable = normalize([
      document.title,
      document.category,
      document.department,
      document.keywords.join(' '),
      document.summary,
      document.changeNote,
      document.content.sections.flatMap((section) => [section.title, ...section.blocks.map(contentBlockText)]).join(' ')
    ].join(' '));
    return searchable.includes(normalizedQuery) || terms.every((term) => searchable.includes(term));
  });
}

export function filterWikiDocuments(documents: WikiDocument[], options: {
  query: string;
  category: string;
  department: string;
  audience?: WikiAudience;
}) {
  return searchWikiDocuments(documents, options.query).filter((document) =>
    (options.category === '전체' || document.category === options.category)
    && (!options.audience || document.audiences.includes(options.audience))
    && (options.department === '전체 부서' || document.department === options.department));
}

export function sortWikiDocuments(documents: WikiDocument[], audience?: WikiAudience) {
  return [...documents].sort((a, b) => {
    if (audience === 'NEW_HIRE') {
      const priority = (a.onboardingPriority ?? 3) - (b.onboardingPriority ?? 3);
      if (priority) return priority;
    }
    return b.publishedAt.localeCompare(a.publishedAt) || b.documentId.localeCompare(a.documentId);
  });
}

export function paginateWikiDocuments(documents: WikiDocument[], requestedPage: number, pageSize = WIKI_PAGE_SIZE) {
  const totalPages = Math.ceil(documents.length / pageSize);
  const currentPage = totalPages ? Math.min(Math.max(Math.trunc(requestedPage) || 1, 1), totalPages) : 1;
  const start = (currentPage - 1) * pageSize;
  return {
    currentPage,
    totalPages,
    totalItems: documents.length,
    items: documents.slice(start, start + pageSize),
    rangeStart: documents.length ? start + 1 : 0,
    rangeEnd: Math.min(start + pageSize, documents.length)
  };
}

export function compactPageItems(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const ordered = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const result: Array<number | 'ellipsis'> = [];
  ordered.forEach((page, index) => {
    if (index && page - ordered[index - 1] > 1) result.push('ellipsis');
    result.push(page);
  });
  return result;
}

export function selectRecentDocuments(documents: WikiDocument[], limit = 4) {
  return [...documents].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit);
}
