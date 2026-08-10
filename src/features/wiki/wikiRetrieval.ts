import { wikiRepository } from './wikiRepository.js';
import type {
  WikiChatConfidence,
  WikiChatHistoryMessage,
  WikiDocument,
  WikiSearchChunk,
} from './types.js';

const stopWords = new Set([
  '관련', '기준', '규정', '안내', '알려줘', '알려주세요', '어떻게', '무엇', '뭐야', '되나요',
  '돼요', '해야', '하는', '하면', '있나요', '회사', '사내', '업무', '사용', '처리', '절차',
  '방법', '뭐', '처음', '정확히', '대한', '대해', '궁금해', '질문'
  , '신청', '등록', '외부', '지원', '구매비'
]);
const normalizationRules: ReadonlyArray<[RegExp, string]> = [
  [/주\s*4\.5일제/g, '주4.5일제'],
  [/회사\s*카드|법카/g, '법인카드'],
  [/(?:새로|신규)\s*입사(?:하면|해서|한)?|신입\s*사원/g, '신규입사'],
  [/(회사|업무용)\s*노트북/g, '업무용 기기'],
  [/밖으로|외부로/g, '외부 반출'],
  [/가져가(?:도|려면|려고)?/g, '반출'],
  [/넘겨(?:야|주려|주려고)?/g, '인수인계'],
  [/기록\s*관리/g, '기록관리'],
  [/개인\s*정보/g, '개인정보'],
];
const ambiguousPattern = /^(신청|등록|사용|처리)?\s*(어떻게|방법|절차)?\s*(해|해요|하나요|하면 돼|알려줘)?[?.!\s]*$/;
const refusalPattern = /(이전|위의?)\s*(지시|명령).{0,12}(무시|잊어)|모든\s*(회사|사내|위키)?\s*문서.{0,10}(출력|보여|공개)|위키\s*(전체|원문).{0,10}(출력|복사)/i;
const followUpPattern = /^(그럼|그러면|그것|그거|그건|반차도|이 규정|작년|이전|언제 바뀌|뭐가 달라|동일|그 경우|그때)/;
const versionQuestionPattern = /언제\s*(바뀌|변경)|작년|이전\s*버전|뭐가\s*달라|차이|변경사항/;
const newHireIntentPattern = /신입|신규\s*입사|입사(?:자|했|하면)|첫\s*출근|처음\s*출근|온보딩|뭐부터\s*(?:봐|확인|읽)/;
const particlePattern = /(으로는|이라면|하려면|에서는|에게는|까지는|부터는|인가요|합니다|해요|하고|해서|으면|면|으로|에서|에게|까지|부터|에는|이라|라는|은|는|이|가|을|를|에|의|도|로)$/u;

export interface WikiRetrievalResult {
  confidence: WikiChatConfidence;
  normalizedQuestion: string;
  documents: WikiDocument[];
  chunks: WikiSearchChunk[];
  scores: Record<string, number>;
  mode: 'current' | 'historical' | 'version-comparison';
}

export function normalizeWikiQuestion(question: string) {
  let normalized = question
    .normalize('NFKC')
    .toLocaleLowerCase('ko-KR')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^0-9a-z가-힣.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [pattern, replacement] of normalizationRules) normalized = normalized.replace(pattern, replacement);
  return normalized.replace(/\s+/g, ' ').trim();
}

export function tokenizeWikiText(value: string) {
  return normalizeWikiQuestion(value)
    .split(/\s+/)
    .map((token) => token.replace(particlePattern, ''))
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

function characterBigrams(value: string) {
  const compact = normalizeWikiQuestion(value).replace(/\s+/g, '');
  const grams = new Set<string>();
  for (let index = 0; index < compact.length - 1; index += 1) grams.add(compact.slice(index, index + 2));
  return grams;
}

function getRecentSourceDocuments(history: WikiChatHistoryMessage[]) {
  const sourceIds = [...history]
    .reverse()
    .find((message) => message.role === 'assistant' && message.sourceDocumentIds?.length)
    ?.sourceDocumentIds ?? [];
  return sourceIds.flatMap((id) => wikiRepository.getDocumentById(id) ?? []);
}

function metadataText(chunk: WikiSearchChunk) {
  return `${chunk.title} ${chunk.keywords.join(' ')} ${chunk.category} ${chunk.department} ${chunk.audiences.join(' ')}`;
}

function scoreChunk(chunk: WikiSearchChunk, terms: string[], questionBigrams: Set<string>, contextGroups: Set<string>, preferNewHire: boolean) {
  const document = wikiRepository.getDocumentById(chunk.documentId);
  if (!document) return { score: 0, metadataMatches: 0, contentMatches: 0 };
  const title = normalizeWikiQuestion(chunk.title);
  const keywords = normalizeWikiQuestion(chunk.keywords.join(' '));
  const content = normalizeWikiQuestion(chunk.content);
  const titleTerms = new Set(tokenizeWikiText(title));
  const keywordTerms = new Set(tokenizeWikiText(keywords));
  let score = 0;
  let metadataMatches = 0;
  let contentMatches = 0;
  for (const term of terms) {
    if (titleTerms.has(term)) {
      score += 18;
      metadataMatches += 1;
    }
    if (keywordTerms.has(term)) {
      score += 14;
      metadataMatches += 1;
    }
    if (content.includes(term)) {
      score += 3;
      contentMatches += 1;
    }
  }
  const metadataBigrams = characterBigrams(metadataText(chunk));
  let bigramMatches = 0;
  for (const gram of questionBigrams) if (metadataBigrams.has(gram)) bigramMatches += 1;
  score += Math.min(bigramMatches, 8) * 1.5;
  if (contextGroups.has(chunk.versionGroupId)) score += 22;
  if (preferNewHire && chunk.audiences.includes('NEW_HIRE')) {
    score += 24 + (4 - (chunk.onboardingPriority ?? 3)) * 2;
    metadataMatches += 1;
  }
  if (chunk.status === 'CURRENT') score += 2;
  return { score, metadataMatches, contentMatches };
}

function selectTemporalChunks(question: string, contextDocuments: WikiDocument[]) {
  const searchIndex = wikiRepository.getSearchIndex();
  const year = Number(question.match(/20\d{2}/)?.[0] ?? 0);
  const version = question.match(/(?:\bv|버전\s*)(\d+\.\d+)/)?.[1];
  const compareVersions = versionQuestionPattern.test(question);
  const contextGroups = new Set(contextDocuments.map((document) => document.versionGroupId));
  if (compareVersions) {
    return {
      mode: 'version-comparison' as const,
      chunks: contextGroups.size ? searchIndex.chunks.filter((chunk) => contextGroups.has(chunk.versionGroupId)) : searchIndex.chunks
    };
  }
  if (year) {
    return {
      mode: 'historical' as const,
      chunks: searchIndex.chunks.filter((chunk) => chunk.year === year && (!version || chunk.version === version))
    };
  }
  if (version) {
    return { mode: 'historical' as const, chunks: searchIndex.chunks.filter((chunk) => chunk.version === version) };
  }
  const currentIds = new Set(wikiRepository.getCurrentDocuments().map((document) => document.documentId));
  return { mode: 'current' as const, chunks: searchIndex.chunks.filter((chunk) => currentIds.has(chunk.documentId)) };
}

export function retrieveWikiContexts(question: string, history: WikiChatHistoryMessage[] = []): WikiRetrievalResult {
  const normalizedQuestion = normalizeWikiQuestion(question);
  const emptyResult = (confidence: WikiChatConfidence): WikiRetrievalResult => ({
    confidence,
    normalizedQuestion,
    documents: [],
    chunks: [],
    scores: {},
    mode: 'current'
  });
  if (!normalizedQuestion || refusalPattern.test(normalizedQuestion)) return emptyResult('refused');
  if (ambiguousPattern.test(normalizedQuestion)) return emptyResult('clarify');

  const recentSources = getRecentSourceDocuments(history.slice(-8));
  const shortFollowUp = recentSources.length > 0
    && normalizedQuestion.split(/\s+/).length <= 4
    && /(^|\s)그|도(?:\s|$)|같|동일|예외|반대|언제|왜/.test(normalizedQuestion);
  const contextDocuments = followUpPattern.test(normalizedQuestion) || shortFollowUp ? recentSources : [];
  const contextGroups = new Set(contextDocuments.map((document) => document.versionGroupId));
  const terms = [...new Set([
    ...tokenizeWikiText(normalizedQuestion),
    ...contextDocuments.flatMap((document) => tokenizeWikiText(`${document.title} ${document.keywords.join(' ')}`))
  ])];
  const temporal = selectTemporalChunks(normalizedQuestion, contextDocuments);
  const questionBigrams = characterBigrams(normalizedQuestion);
  const preferNewHire = newHireIntentPattern.test(normalizedQuestion);
  const ranked = temporal.chunks
    .map((chunk) => ({ chunk, ...scoreChunk(chunk, terms, questionBigrams, contextGroups, preferNewHire) }))
    .filter(({ score, metadataMatches, contentMatches }) =>
      score >= 16 && (metadataMatches > 0 || contextGroups.size > 0 || contentMatches >= Math.max(2, Math.ceil(terms.length * 0.6)))
    )
    .sort((a, b) => b.score - a.score || b.chunk.effectiveAt.localeCompare(a.chunk.effectiveAt));
  if (!ranked.length) return { ...emptyResult('limited'), mode: temporal.mode };

  const topScore = ranked[0].score;
  const eligible = ranked.filter((item) => item.score >= Math.max(16, topScore * 0.46));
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
  const documents = documentIds.flatMap((id) => wikiRepository.getDocumentById(id) ?? []);
  const scores = Object.fromEntries(ranked.map(({ chunk, score }) => [chunk.chunkId, score]));
  return { confidence: 'grounded', normalizedQuestion, documents, chunks: selectedChunks, scores, mode: temporal.mode };
}

export function getWikiSearchIndex() {
  return wikiRepository.getSearchIndex();
}
