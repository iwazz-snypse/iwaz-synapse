import { knowledgeAnswers, wikiDocuments } from '../mocks/wiki.mock';
import type { WikiDocument } from '../types';

const wikiDocumentById = new Map(wikiDocuments.map((document) => [document.id, document]));

export interface GroundedWikiAnswer {
  answer: string;
  sources: WikiDocument[];
}

export function getWikiDocument(documentId: number) {
  return wikiDocumentById.get(documentId);
}

export function getRelatedWikiDocuments(document: WikiDocument) {
  return document.relatedDocumentIds.flatMap((documentId) => {
    const related = getWikiDocument(documentId);
    return related ? [related] : [];
  });
}

export function getGroundedWikiAnswer(question: string): GroundedWikiAnswer | null {
  const keyword = Object.keys(knowledgeAnswers).find((item) => question.includes(item));
  if (!keyword) return null;

  const rule = knowledgeAnswers[keyword];
  const sources = rule.sourceIds.flatMap((documentId) => {
    const document = getWikiDocument(documentId);
    return document?.status === '게시' ? [document] : [];
  });

  return sources.length === rule.sourceIds.length ? { answer: rule.answer, sources } : null;
}

export function getWikiConnectionErrors() {
  return wikiDocuments.flatMap((document) => document.relatedDocumentIds
    .filter((relatedId) => !wikiDocumentById.has(relatedId))
    .map((relatedId) => `${document.id} 문서의 관련 위키 ${relatedId}를 찾을 수 없습니다.`))
    .concat(Object.entries(knowledgeAnswers).flatMap(([keyword, rule]) => rule.sourceIds
      .filter((sourceId) => !wikiDocumentById.has(sourceId))
      .map((sourceId) => `${keyword} 답변의 근거 위키 ${sourceId}를 찾을 수 없습니다.`)));
}
