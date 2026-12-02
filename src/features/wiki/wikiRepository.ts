import { searchWikiDocuments, selectCurrentDocuments } from './wikiSelectors';
import { normalizeWikiCategory, WIKI_CATEGORIES } from './wikiCategories';
import type { WikiDatasetIndex, WikiDocument, WikiDocumentContent, WikiSearchIndex, WikiVersionGroup } from './types';

const emptyIndex: WikiDatasetIndex = {
  dataset: {
    name: 'iWAZ Synapse 위키',
    description: '위키 데이터를 불러오는 중입니다.',
    generatedAt: '',
    years: [],
    documentCount: 0,
    documentsPerYear: {},
    sourceKind: 'external-company-board-export'
  },
  categories: [],
  versionGroups: [],
  documents: []
};

const emptySearchIndex: WikiSearchIndex = {
  generatedAt: '',
  documentCount: 0,
  chunkCount: 0,
  chunks: []
};

export function createWikiRepository() {
  let index = emptyIndex;
  let searchIndex = emptySearchIndex;
  let documents: WikiDocument[] = [];
  let documentById = new Map<string, WikiDocument>();
  let groupById = new Map<string, WikiVersionGroup>();

  function initialize(
    nextIndex: WikiDatasetIndex,
    documentContents: Record<string, WikiDocumentContent>,
    nextSearchIndex: WikiSearchIndex
  ) {
    const contentText = (documentId: string) => (documentContents[documentId]?.sections ?? []).flatMap((section) => section.blocks.flatMap((block) => block.type === 'table' ? [...block.columns, ...block.rows.flat()] : [block.text])).join(' ');
    const normalizedDocuments = nextIndex.documents.map((document) => ({ ...document, category: normalizeWikiCategory(document.category, { title: document.title, department: document.department, keywords: document.keywords, text: contentText(document.documentId), attachmentNames: document.attachments.map((attachment) => attachment.name) }) }));
    const normalizedById = new Map(normalizedDocuments.map((document) => [document.documentId, document]));
    nextIndex.versionGroups.forEach((group) => {
      const currentCategory = normalizedById.get(group.currentId)?.category;
      if (!currentCategory) return;
      group.versions.forEach((documentId) => {
        const document = normalizedById.get(documentId);
        if (document) document.category = currentCategory;
      });
    });
    index = {
      ...nextIndex,
      categories: [...WIKI_CATEGORIES],
      documents: normalizedDocuments
    };
    const categoryByDocumentId = new Map(normalizedDocuments.map((document) => [document.documentId, document.category]));
    searchIndex = {
      ...nextSearchIndex,
      chunks: nextSearchIndex.chunks.map((chunk) => ({ ...chunk, category: categoryByDocumentId.get(chunk.documentId) ?? normalizeWikiCategory(chunk.category, { title: chunk.title, department: chunk.department, keywords: chunk.keywords, text: chunk.content }), audiences: chunk.audiences ?? [] }))
    };
    documents = index.documents.map((document) => ({
      ...document,
      audiences: document.audiences ?? [],
      content: documentContents[document.documentId] ?? { sections: [] }
    }));
    documentById = new Map(documents.map((document) => [document.documentId, document]));
    groupById = new Map(index.versionGroups.map((group) => [group.versionGroupId, group]));
  }

  function validateIndex() {
    const errors: string[] = [];
    const ids = new Set<string>();
    const categories = new Set(index.categories);
    for (const document of documents) {
      if (ids.has(document.documentId)) errors.push(`중복 문서 ID: ${document.documentId}`);
      ids.add(document.documentId);
      if (!categories.has(document.category)) errors.push(`등록되지 않은 카테고리: ${document.documentId}`);
      if (document.audiences.some((audience) => audience !== 'NEW_HIRE')) errors.push(`지원하지 않는 대상자 분류: ${document.documentId}`);
      if (document.supersedesId && !documentById.has(document.supersedesId)) errors.push(`직전 버전 누락: ${document.documentId}`);
      if (!document.sourceHtmlPath) errors.push(`원본 참조 경로 누락: ${document.documentId}`);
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

  return {
    initialize,
    get dataset() { return index.dataset; },
    get categories() { return index.categories; },
    get years() { return [...index.dataset.years].sort((a, b) => b - a); },
    get versionGroups() { return index.versionGroups; },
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
}

export const wikiRepository = createWikiRepository();
export type WikiRepository = typeof wikiRepository;
export const initializeWikiRepository = wikiRepository.initialize;
export const validateIndex = wikiRepository.validate;

export function resetWikiRepository() {
  initializeWikiRepository(emptyIndex, {}, emptySearchIndex);
}
