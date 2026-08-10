import type { WikiDocument, WikiVersionGroup } from './types.js';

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
}) {
  return searchWikiDocuments(documents, options.query).filter((document) =>
    (options.category === '전체' || document.category === options.category)
    && (options.department === '전체 부서' || document.department === options.department));
}

export function selectRecentDocuments(documents: WikiDocument[], limit = 4) {
  return [...documents].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit);
}
