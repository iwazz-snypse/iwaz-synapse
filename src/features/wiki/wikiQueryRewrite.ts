import { expandWikiDomainAliases } from './wikiDomainAliases.js';
import { normalizeWikiQueryText, tokenizeNormalizedWikiText } from './wikiQueryNormalizer.js';
import type { WikiDocument } from './types.js';

export type WikiQueryIntent = 'POLICY_LOOKUP' | 'POLICY_PROCEDURE' | 'POLICY_CHANGE' | 'HISTORICAL_LOOKUP' | 'NEW_HIRE_GUIDE' | 'GENERAL_LOOKUP';

export interface WikiQueryRewrite {
  originalQuery: string;
  normalizedQuery: string;
  resolvedQuery: string;
  retrievalQuery: string;
  directTerms: string[];
  concepts: string[];
  aliases: string[];
  expandedTerms: string[];
  intent: WikiQueryIntent;
  usedConversationContext: boolean;
}

const contextualFollowUpPattern = /^(그럼|그러면|그것|그거|그건|그 규정|그 제도|반차도|작년|이전|언제|뭐가 달라|동일|그 경우|그때)/;
const procedurePattern = /어떻게|방법|절차|신청|등록|연결|설정|이용|사용|해야|하려면|뭐부터/;
const changePattern = /바뀌|변경|달라|차이|최신|시행|언제부터/;
const historicalPattern = /20\d{2}|작년|이전|과거|옛날|버전/;
const newHirePattern = /신입|신규입사|첫 출근|처음 입사|온보딩/;

function inferIntent(query: string): WikiQueryIntent {
  if (historicalPattern.test(query)) return 'HISTORICAL_LOOKUP';
  if (changePattern.test(query)) return 'POLICY_CHANGE';
  if (newHirePattern.test(query)) return 'NEW_HIRE_GUIDE';
  if (procedurePattern.test(query)) return 'POLICY_PROCEDURE';
  if (query.length <= 24) return 'POLICY_LOOKUP';
  return 'GENERAL_LOOKUP';
}

export function rewriteWikiQuery(originalQuery: string, contextDocuments: WikiDocument[] = []): WikiQueryRewrite {
  const normalizedQuery = normalizeWikiQueryText(originalQuery);
  const useContext = contextDocuments.length > 0 && (
    contextualFollowUpPattern.test(normalizedQuery)
    || (normalizedQuery.split(/\s+/).length <= 4 && /(^|\s)그|도(?:\s|$)|같|동일|예외|반대|언제|왜/.test(normalizedQuery))
  );
  const contextPhrase = useContext
    ? contextDocuments.slice(0, 2).map((document) => `${document.title} ${document.keywords.slice(0, 3).join(' ')}`).join(' ')
    : '';
  const resolvedQuery = normalizeWikiQueryText(`${normalizedQuery} ${contextPhrase}`);
  const expansion = expandWikiDomainAliases(resolvedQuery);
  const directTerms = [...new Set(tokenizeNormalizedWikiText(normalizedQuery))];
  const contextTerms = useContext ? tokenizeNormalizedWikiText(contextPhrase).slice(0, 8) : [];
  const expandedTerms = [...new Set([
    ...directTerms,
    ...expansion.concepts,
    ...expansion.aliases,
    ...contextTerms
  ])];
  return {
    originalQuery,
    normalizedQuery,
    resolvedQuery,
    retrievalQuery: normalizeWikiQueryText(`${resolvedQuery} ${expansion.concepts.join(' ')}`),
    directTerms,
    concepts: expansion.concepts,
    aliases: expansion.aliases,
    expandedTerms,
    intent: inferIntent(resolvedQuery),
    usedConversationContext: useContext
  };
}
