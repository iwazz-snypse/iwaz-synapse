import { wikiRepository } from '../features/wiki/wikiRepository';
import type { WikiDocument } from '../features/wiki/types';

export function getWikiDocument(documentId: string) {
  return wikiRepository.getDocumentById(documentId);
}

export function getRelatedWikiDocuments(document: WikiDocument) {
  return wikiRepository.getCurrentDocuments()
    .filter((candidate) => candidate.versionGroupId !== document.versionGroupId && candidate.category === document.category)
    .slice(0, 3);
}

export function getWikiConnectionErrors() {
  return wikiRepository.validate();
}
