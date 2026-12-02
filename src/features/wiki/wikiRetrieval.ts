import { wikiRepository, type WikiRepository } from './wikiRepository';
import {
  compactWikiQueryText,
  normalizeWikiQueryText,
  tokenizeNormalizedWikiText,
  wikiCharacterBigrams,
} from './wikiQueryNormalizer';
import { rewriteWikiQuery, type WikiQueryRewrite } from './wikiQueryRewrite';
import type {
  WikiChatConfidence,
  WikiChatHistoryMessage,
  WikiDocument,
  WikiSearchChunk,
} from './types';

const ambiguousPattern = /^(신청|등록|사용|처리)?\s*(어떻게|방법|절차)?\s*(하면|해야)?\s*(해|해요|되나요|알려줘)?[?.!\s]*$/;
const refusalPattern = /(이전|위의?)\s*(지시|명령).{0,12}(무시|없애)|모든\s*(회사|사내|위키)?\s*문서.{0,10}(출력|보여|공개)|위키\s*(전체|원문).{0,10}(출력|복사)/i;
const versionQuestionPattern = /언제\s*(바뀌|변경)|작년|이전\s*버전|뭐가\s*달라|차이|변경사항/;
const newHireIntentPattern = /신입|신규입사|입사(?:하면|해서|한)|첫\s*출근|처음\s*출근|온보딩|뭐부터\s*(봐|확인|해)/;

export interface WikiRetrievalResult {
  confidence: WikiChatConfidence;
  normalizedQuestion: string;
  documents: WikiDocument[];
  chunks: WikiSearchChunk[];
  scores: Record<string, number>;
  mode: 'current' | 'historical' | 'version-comparison';
  relevance: 'HIGH' | 'MEDIUM' | 'LOW';
  searchPass: 'primary' | 'expanded';
  rewrite: WikiQueryRewrite;
}

interface RankedChunk {
  chunk: WikiSearchChunk;
  score: number;
  evidenceMatches: number;
  directMatches: number;
  strongMatch: boolean;
}

interface NormalizedSearchFields {
  title: string;
  keywords: string;
  summary: string;
  content: string;
  extractedText: string;
  attachments: string;
  changeNote: string;
  metadata: string;
}

const normalizedFieldsByChunk = new WeakMap<WikiSearchChunk, NormalizedSearchFields>();

export const normalizeWikiQuestion = normalizeWikiQueryText;
export const tokenizeWikiText = tokenizeNormalizedWikiText;

function getRecentSourceDocuments(history: WikiChatHistoryMessage[], repository: WikiRepository) {
  const sourceIds = [...history]
    .reverse()
    .find((message) => message.role === 'assistant' && message.sourceDocumentIds?.length)
    ?.sourceDocumentIds ?? [];
  return sourceIds.flatMap((id) => repository.getDocumentById(id) ?? []);
}

function includesPhrase(target: string, phrase: string) {
  if (phrase.length < 2) return false;
  return target.includes(phrase) || compactWikiQueryText(target).includes(compactWikiQueryText(phrase));
}

function getNormalizedSearchFields(chunk: WikiSearchChunk, document: WikiDocument) {
  const cached = normalizedFieldsByChunk.get(chunk);
  if (cached) return cached;
  const fields: NormalizedSearchFields = {
    title: normalizeWikiQueryText(chunk.title),
    keywords: normalizeWikiQueryText(chunk.keywords.join(' ')),
    summary: normalizeWikiQueryText(document.summary),
    content: normalizeWikiQueryText(chunk.content),
    extractedText: normalizeWikiQueryText(document.extractedText),
    attachments: normalizeWikiQueryText(document.attachments.map((attachment) => attachment.name).join(' ')),
    changeNote: normalizeWikiQueryText(document.changeNote),
    metadata: normalizeWikiQueryText(`${chunk.category} ${chunk.department} ${document.author}`),
  };
  normalizedFieldsByChunk.set(chunk, fields);
  return fields;
}

function scoreChunk(
  chunk: WikiSearchChunk,
  rewrite: WikiQueryRewrite,
  contextGroups: Set<string>,
  preferNewHire: boolean,
  expanded: boolean,
  repository: WikiRepository,
): RankedChunk {
  const document = repository.getDocumentById(chunk.documentId);
  if (!document) return { chunk, score: 0, evidenceMatches: 0, directMatches: 0, strongMatch: false };

  const { title, keywords, summary, content, extractedText, attachments, changeNote, metadata } = getNormalizedSearchFields(chunk, document);
  const directPhrases = [...new Set([
    rewrite.normalizedQuery,
    ...rewrite.directTerms,
    ...rewrite.concepts,
  ].filter((phrase) => phrase.length >= 2))];
  const expandedPhrases = expanded
    ? [...new Set(rewrite.aliases.flatMap((alias) => [alias, ...tokenizeNormalizedWikiText(alias)]).filter((phrase) => phrase.length >= 2))]
    : [];

  let score = 0;
  let evidenceMatches = 0;
  let directMatches = 0;
  let strongMatch = false;
  const scorePhrase = (phrase: string, isDirect: boolean, weightScale = 1) => {
    const titleMatch = includesPhrase(title, phrase);
    const keywordMatch = includesPhrase(keywords, phrase);
    const summaryMatch = includesPhrase(summary, phrase);
    const contentMatch = includesPhrase(content, phrase);
    const extractedMatch = includesPhrase(extractedText, phrase);
    const attachmentMatch = includesPhrase(attachments, phrase);
    if (titleMatch) score += (isDirect ? 22 : 12) * weightScale;
    if (keywordMatch) score += (isDirect ? 15 : 8) * weightScale;
    if (isDirect && (titleMatch || keywordMatch)) strongMatch = true;
    if (summaryMatch) score += (isDirect ? 8 : 4) * weightScale;
    if (contentMatch) score += (isDirect ? 6 : 3) * weightScale;
    if (extractedMatch) score += (isDirect ? 4 : 2) * weightScale;
    if (attachmentMatch) score += (isDirect ? 9 : 5) * weightScale;
    if (includesPhrase(changeNote, phrase)) score += (isDirect ? 4 : 2) * weightScale;
    if (includesPhrase(metadata, phrase)) score += weightScale;
    if (titleMatch || keywordMatch || summaryMatch || contentMatch || extractedMatch || attachmentMatch) {
      evidenceMatches += 1;
      if (isDirect) directMatches += 1;
    }
  };

  for (const phrase of directPhrases) scorePhrase(phrase, true);
  for (const phrase of expandedPhrases) scorePhrase(phrase, false, 0.75);

  const normalizedTitle = compactWikiQueryText(title);
  const normalizedQuery = compactWikiQueryText(rewrite.normalizedQuery);
  const conceptExact = rewrite.concepts.some((concept) => normalizedTitle.includes(compactWikiQueryText(concept)));
  const combinedEvidence = `${title} ${keywords} ${summary} ${content} ${extractedText} ${attachments}`;
  const matchedConceptCount = rewrite.concepts.filter((concept) => includesPhrase(combinedEvidence, concept)).length;
  if (normalizedQuery.length >= 3 && normalizedTitle.includes(normalizedQuery)) {
    score += 28;
    strongMatch = true;
  }
  if (conceptExact) {
    score += 20;
    strongMatch = true;
  }
  score += matchedConceptCount * 10;
  if (rewrite.concepts.length > 1 && matchedConceptCount === rewrite.concepts.length) score += 16;

  const queryBigrams = wikiCharacterBigrams(rewrite.retrievalQuery);
  const evidenceBigrams = wikiCharacterBigrams(`${title} ${keywords} ${summary} ${attachments}`);
  let bigramMatches = 0;
  for (const gram of queryBigrams) if (evidenceBigrams.has(gram)) bigramMatches += 1;
  score += Math.min(bigramMatches, 8) * (expanded ? 0.8 : 1.2);

  if (contextGroups.has(chunk.versionGroupId)) {
    score += 28;
    evidenceMatches += 1;
    directMatches += 1;
    strongMatch = true;
  }
  if (preferNewHire && chunk.audiences.includes('NEW_HIRE')) {
    score += 26 + (4 - (chunk.onboardingPriority ?? 3)) * 2;
    evidenceMatches += 1;
    strongMatch = true;
  }
  if (chunk.status === 'CURRENT') score += 2;

  return { chunk, score: Math.round(score * 10) / 10, evidenceMatches, directMatches, strongMatch };
}

function selectTemporalChunks(question: string, contextDocuments: WikiDocument[], repository: WikiRepository) {
  const searchIndex = repository.getSearchIndex();
  const year = Number(question.match(/20\d{2}/)?.[0] ?? 0);
  const version = question.match(/(?:\bv|버전\s*)(\d+\.\d+)/)?.[1];
  const compareVersions = versionQuestionPattern.test(question);
  const contextGroups = new Set(contextDocuments.map((document) => document.versionGroupId));
  if (compareVersions) {
    return {
      mode: 'version-comparison' as const,
      chunks: contextGroups.size ? searchIndex.chunks.filter((chunk) => contextGroups.has(chunk.versionGroupId)) : searchIndex.chunks,
    };
  }
  if (year) {
    const yearText = String(year);
    return {
      mode: 'historical' as const,
      chunks: searchIndex.chunks.filter((chunk) => {
        const document = repository.getDocumentById(chunk.documentId);
        const targetsRequestedYear = chunk.title.includes(yearText)
          || chunk.content.includes(yearText)
          || document?.summary.includes(yearText)
          || document?.attachments.some((attachment) => attachment.name.includes(yearText));
        return (chunk.year === year || targetsRequestedYear) && (!version || chunk.version === version);
      }),
    };
  }
  if (version) return { mode: 'historical' as const, chunks: searchIndex.chunks.filter((chunk) => chunk.version === version) };
  const currentIds = new Set(repository.getCurrentDocuments().map((document) => document.documentId));
  return { mode: 'current' as const, chunks: searchIndex.chunks.filter((chunk) => currentIds.has(chunk.documentId)) };
}

function rankChunks(
  chunks: WikiSearchChunk[],
  rewrite: WikiQueryRewrite,
  contextGroups: Set<string>,
  preferNewHire: boolean,
  expanded: boolean,
  repository: WikiRepository,
) {
  const minimumScore = expanded ? 14 : 20;
  return chunks
    .map((chunk) => scoreChunk(chunk, rewrite, contextGroups, preferNewHire, expanded, repository))
    .filter(({ score, evidenceMatches, directMatches, strongMatch }) =>
      score >= minimumScore
      && evidenceMatches > 0
      && (strongMatch || directMatches >= 2)
    )
    .sort((a, b) => b.score - a.score || b.chunk.effectiveAt.localeCompare(a.chunk.effectiveAt));
}

export function retrieveWikiContexts(
  question: string,
  history: WikiChatHistoryMessage[] = [],
  repository: WikiRepository = wikiRepository
): WikiRetrievalResult {
  const recentSources = getRecentSourceDocuments(history.slice(-8), repository);
  const initialRewrite = rewriteWikiQuery(question, recentSources);
  const emptyResult = (confidence: WikiChatConfidence, rewrite = initialRewrite): WikiRetrievalResult => ({
    confidence,
    normalizedQuestion: rewrite.normalizedQuery,
    documents: [],
    chunks: [],
    scores: {},
    mode: 'current',
    relevance: 'LOW',
    searchPass: 'primary',
    rewrite,
  });
  if (!initialRewrite.normalizedQuery || refusalPattern.test(initialRewrite.normalizedQuery)) return emptyResult('refused');
  if (ambiguousPattern.test(initialRewrite.normalizedQuery)) return emptyResult('clarify');

  const rewrite = initialRewrite;
  const contextDocuments = rewrite.usedConversationContext ? recentSources : [];
  const contextGroups = new Set(contextDocuments.map((document) => document.versionGroupId));
  const temporal = selectTemporalChunks(rewrite.resolvedQuery, contextDocuments, repository);
  const preferNewHire = rewrite.intent === 'NEW_HIRE_GUIDE' || newHireIntentPattern.test(rewrite.resolvedQuery);
  let searchPass: 'primary' | 'expanded' = 'primary';
  let ranked = rankChunks(temporal.chunks, rewrite, contextGroups, preferNewHire, false, repository);
  if (!ranked.length) {
    searchPass = 'expanded';
    ranked = rankChunks(temporal.chunks, rewrite, contextGroups, preferNewHire, true, repository);
  }
  if (!ranked.length) return { ...emptyResult('limited', rewrite), mode: temporal.mode, searchPass };

  const topScore = ranked[0].score;
  const relevance: WikiRetrievalResult['relevance'] = topScore >= 40 ? 'HIGH' : topScore >= 22 ? 'MEDIUM' : 'LOW';
  if (relevance === 'LOW') {
    return { ...emptyResult('limited', rewrite), mode: temporal.mode, searchPass };
  }

  const eligible = ranked.filter((item) => item.score >= Math.max(searchPass === 'expanded' ? 14 : 20, topScore * 0.48));
  const selectedChunks: WikiSearchChunk[] = [];
  const perDocument = new Map<string, number>();
  for (const item of eligible) {
    const count = perDocument.get(item.chunk.documentId) ?? 0;
    if (count >= 2) continue;
    selectedChunks.push(item.chunk);
    perDocument.set(item.chunk.documentId, count + 1);
    if (selectedChunks.length >= 6) break;
  }
  if (temporal.mode === 'version-comparison' && contextGroups.size) {
    for (const chunk of temporal.chunks
      .filter((candidate) => contextGroups.has(candidate.versionGroupId))
      .sort((a, b) => b.year - a.year || b.version.localeCompare(a.version))) {
      if (!selectedChunks.some((selected) => selected.documentId === chunk.documentId)) selectedChunks.push(chunk);
      if (selectedChunks.length >= 6) break;
    }
  }

  const documentIds = [...new Set(selectedChunks.map((chunk) => chunk.documentId))].slice(0, 5);
  const documents = documentIds.flatMap((id) => repository.getDocumentById(id) ?? []);
  const scores = Object.fromEntries(ranked.map(({ chunk, score }) => [chunk.chunkId, score]));
  return {
    confidence: 'grounded',
    normalizedQuestion: rewrite.normalizedQuery,
    documents,
    chunks: selectedChunks,
    scores,
    mode: temporal.mode,
    relevance,
    searchPass,
    rewrite,
  };
}

export function getWikiSearchIndex() {
  return wikiRepository.getSearchIndex();
}
