import indexData from './data/index.json' with { type: 'json' };
import documentContentsData from './data/documentContents.json' with { type: 'json' };
import searchIndexData from './data/searchIndex.json' with { type: 'json' };
import { searchWikiDocuments, selectCurrentDocuments } from './wikiSelectors.js';
import type { WikiDatasetIndex, WikiDocument, WikiDocumentContent, WikiSearchIndex, WikiVersionGroup } from './types.js';

const index = indexData as WikiDatasetIndex;
const documentContents = documentContentsData as Record<string, WikiDocumentContent>;
const searchIndex = searchIndexData as WikiSearchIndex;

const prototypeDisclaimer =
  /\s*모든 내용은 프로토타입 화면과 검색 기능 검증을 위해 작성된 가상 예시이며 실제 조직의 규정이나 운영정보가 아닙니다\./g;

function normalizeDocumentContent(content?: WikiDocumentContent): WikiDocumentContent {
  return {
    sections: (content?.sections ?? []).map((section) => ({
      ...section,
      blocks: section.blocks.map((block) => block.type === 'table' ? {
        ...block,
        columns: block.columns.map((cell) => cell.replace(prototypeDisclaimer, '').trim()),
        rows: block.rows.map((row) => row.map((cell) => cell.replace(prototypeDisclaimer, '').trim()))
      } : {
        ...block,
        text: block.text.replace(prototypeDisclaimer, '').trim()
      })
    }))
  };
}

const documents: WikiDocument[] = index.documents.map((document) => ({
  ...document,
  fileUrl: `/wiki-data/${document.file.split('/').map(encodeURIComponent).join('/')}`,
  content: normalizeDocumentContent(documentContents[document.documentId])
}));
const documentById = new Map(documents.map((document) => [document.documentId, document]));
const groupById = new Map(index.versionGroups.map((group) => [group.versionGroupId, group]));

export const featuredWikiDocumentIds = [
  'RULE-WORKWEEK-2026-1.0',
  'INFRA-ASSET-AUDIT-2026-2.0',
  'MANUAL-CALENDAR-2026-1.0'
] as const;

function validateIndex() {
  const errors: string[] = [];
  const ids = new Set<string>();
  const categories = new Set(index.categories);
  const allowedStatuses = new Set(['CURRENT', 'SUPERSEDED']);

  for (const document of documents) {
    if (ids.has(document.documentId)) errors.push(`중복 문서 ID: ${document.documentId}`);
    ids.add(document.documentId);
    if (!categories.has(document.category)) errors.push(`등록되지 않은 카테고리: ${document.documentId}`);
    if (!allowedStatuses.has(document.status)) errors.push(`잘못된 문서 상태: ${document.documentId}`);
    if (document.supersedesId && !documentById.has(document.supersedesId)) errors.push(`직전 버전 누락: ${document.documentId}`);
    if (!/^20\d{2}\/.+\.(pdf|html)$/i.test(document.file)) errors.push(`잘못된 원문 경로: ${document.documentId}`);
    if (!document.content.sections.length) errors.push(`문서 본문 누락: ${document.documentId}`);
  }
  for (const group of index.versionGroups) {
    if (!documentById.has(group.currentId)) errors.push(`현재 버전 누락: ${group.versionGroupId}`);
    for (const versionId of group.versions) {
      if (!documentById.has(versionId)) errors.push(`버전 문서 누락: ${group.versionGroupId}/${versionId}`);
    }
  }
  if (searchIndex.documentCount !== documents.length) errors.push('검색 인덱스 문서 수 불일치');
  for (const chunk of searchIndex.chunks) {
    if (!documentById.has(chunk.documentId)) errors.push(`검색 인덱스 문서 누락: ${chunk.documentId}`);
  }
  return errors;
}

export const wikiRepository = {
  dataset: index.dataset,
  categories: index.categories,
  years: [...index.dataset.years].sort((a, b) => b - a),
  versionGroups: index.versionGroups,
  getAllDocuments: () => documents,
  getSearchIndex: () => searchIndex,
  getSearchChunks: () => searchIndex.chunks,
  getCurrentDocuments: () => selectCurrentDocuments(documents, index.versionGroups),
  getDocumentById: (documentId: string) => documentById.get(documentId),
  getDocumentsByCategory: (category: string) => documents.filter((document) => document.category === category),
  getVersionsByGroup: (versionGroupId: string) => {
    const group = groupById.get(versionGroupId);
    return group ? group.versions.flatMap((id) => documentById.get(id) ?? []) : [];
  },
  getVersionGroup: (versionGroupId: string): WikiVersionGroup | undefined => groupById.get(versionGroupId),
  getCurrentVersion: (versionGroupId: string) => {
    const currentId = groupById.get(versionGroupId)?.currentId;
    return currentId ? documentById.get(currentId) : undefined;
  },
  searchDocuments: (query: string, source = documents) => searchWikiDocuments(source, query),
  validate: validateIndex
};
