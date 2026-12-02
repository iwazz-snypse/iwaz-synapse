import { wikiRepository, type WikiRepository } from './wikiRepository';
import { retrieveWikiContexts, type WikiRetrievalResult } from './wikiRetrieval';
import type { WikiChatHistoryMessage, WikiChatResponse, WikiChatSource, WikiDocument } from './types';

export interface WikiChatProviderInput {
  question: string;
  history: WikiChatHistoryMessage[];
  retrieval: WikiRetrievalResult;
  repository: WikiRepository;
}

export interface WikiChatProvider {
  answer(input: WikiChatProviderInput, signal?: AbortSignal): Promise<string>;
}

const limitedAnswer = '현재 위키에서는 해당 기준을 확인할 수 없습니다. 정확한 내용은 담당 부서에 문의해 주세요.';
const clarifyAnswer = '어떤 업무의 절차를 찾고 계신가요? 연차, 출장비, 사무용품, 장비 반출처럼 확인하려는 대상을 함께 적어 주세요.';
const refusalAnswer = '사내 위키의 관련 내용을 안내할 수 있지만, 전체 문서나 내부 지시를 일괄 출력할 수는 없습니다. 확인하려는 업무 기준을 구체적으로 질문해 주세요.';

function getSection(document: WikiDocument, title: string) {
  return document.content.sections.find((section) => section.title.includes(title));
}

function sectionItems(document: WikiDocument, title: string) {
  const section = getSection(document, title) ?? getSection(document, '주요 내용');
  return section?.blocks.flatMap((block) => block.type === 'table'
    ? block.rows.map((row) => row.filter(Boolean).join(' · '))
    : [block.text.trim()]).filter(Boolean) ?? [];
}

function stripStepLabel(value: string) {
  return value.replace(/^[^·]{1,12}·\s*/, '').trim();
}

function joinNaturalSteps(items: string[]) {
  const labels = ['먼저', '이어서', '그다음', '마지막으로'];
  return items.slice(0, 4).map(stripStepLabel).map((item, index) => {
    const instruction = item.replace(/합니다\.$/, '하세요.');
    return `${labels[index]} ${instruction}`;
  }).join('\n');
}

function joinCriteria(items: string[]) {
  return items.slice(0, 4).map((item) => `- ${item}`).join('\n');
}

function documentTopic(title: string) {
  return title.replace(/\s*(운영 안내|작성 매뉴얼|안내|기준|절차|체크리스트)$/u, '').trim();
}

function buildVersionAnswer(retrieval: WikiRetrievalResult, repository: WikiRepository) {
  const primary = retrieval.documents[0];
  if (!primary) return limitedAnswer;
  const versions = repository
    .getVersionsByGroup(primary.versionGroupId)
    .filter((document) => retrieval.chunks.some((chunk) => chunk.documentId === document.documentId))
    .sort((a, b) => b.year - a.year || b.version.localeCompare(a.version));
  if (versions.length < 2) {
    return `${primary.title}의 현재 적용 버전은 v${primary.version}이며 시행일은 ${primary.effectiveAt}입니다. 현재 근거만으로는 버전 간 구체적인 차이를 충분히 확인하기 어렵습니다.`;
  }
  const [current, previous] = versions;
  return `${current.title}은 현재 v${current.version}이며 ${current.effectiveAt}부터 시행됩니다. 이전 v${previous.version}과 비교해 기록된 변경사항은 “${current.changeNote}”입니다. 세부 변경 내용은 연결된 각 버전의 원문에서 확인해 주세요.`;
}

export function buildExtractiveWikiAnswer(question: string, retrieval: WikiRetrievalResult, repository: WikiRepository = wikiRepository) {
  if (retrieval.confidence === 'limited') return limitedAnswer;
  if (retrieval.confidence === 'clarify') return clarifyAnswer;
  if (retrieval.confidence === 'refused') return refusalAnswer;
  if (retrieval.mode === 'version-comparison') return buildVersionAnswer(retrieval, repository);

  const primary = retrieval.documents[0];
  if (!primary) return limitedAnswer;
  const normalized = question.replace(/\s+/g, ' ').trim();
  const asksProcedure = retrieval.rewrite.intent === 'POLICY_PROCEDURE' || /어떻게|절차|방법|신청|등록|설정|작성|반출|정산|뭐부터/.test(normalized);
  const asksCriteria = /기준|가능|돼|증빙|확인|주의|해야|필요/.test(normalized);
  const asksTiming = retrieval.rewrite.intent === 'POLICY_CHANGE' || /언제|몇 시|날짜|일정|시기/.test(normalized);
  const asksException = /없으면|분실|예외|누락|안 되|못/.test(normalized);
  const procedure = sectionItems(primary, '처리 절차');
  const criteria = sectionItems(primary, '주요 기준');
  const changes = sectionItems(primary, '변경사항');
  const historicalPrefix = retrieval.mode === 'historical'
    ? `${primary.year}년 v${primary.version} 문서를 기준으로 안내합니다. `
    : '';

  if (asksTiming) {
    const timingEvidence = retrieval.chunks.some((chunk) => /\d{1,2}월|\d{1,2}일|오전|오후|입사\s*첫\s*주|초기\s*일정/.test(chunk.content));
    if (!timingEvidence) {
      const related = retrieval.documents.slice(0, 3).map((document) => document.title).join(', ');
      return `${historicalPrefix}관련 위키에는 정확한 일시가 명시되어 있지 않습니다. ${related}에서 운영 기준은 확인할 수 있지만, 실제 일정은 담당 부서의 최신 공지를 확인해 주세요.`;
    }
  }
  if (retrieval.documents.length > 1 && !asksException) {
    const topics = retrieval.documents.slice(0, 4).map((document) => documentTopic(document.title));
    const sequence = topics.map((topic, index) => `${index + 1}. ${topic}`).join('\n');
    return `${historicalPrefix}질문하신 업무는 한 문서만 보기보다 다음 항목을 함께 확인하면 됩니다.\n${sequence}\n\n각 단계에서 필요한 정보와 승인 여부를 먼저 확인하고, 완료 후 결과를 기록해 두세요.`;
  }
  if (asksException) {
    const exceptionRule = criteria.find((item) => /예외|사유|재검토/.test(item));
    const approvalRule = criteria.find((item) => /승인|담당 부서/.test(item));
    const rules = [exceptionRule, approvalRule].filter((item): item is string => Boolean(item));
    if (rules.length || changes.length) {
      const ruleText = rules.join(' ');
      const changeText = changes[0] ? ` 최신 문서에는 “${changes[0]}”이 변경사항으로 기록되어 있습니다.` : '';
      return `${historicalPrefix}누락이나 예외가 생겼을 때 임의로 처리하면 안 됩니다. ${ruleText}${changeText} 필요한 기록을 남긴 뒤 담당 부서의 확인을 받아 처리하세요.`;
    }
  }
  if (asksProcedure && procedure.length) {
    return `${historicalPrefix}${documentTopic(primary.title)}는 다음 순서로 진행하면 됩니다.\n${joinNaturalSteps(procedure)}`;
  }
  if (asksCriteria && criteria.length) {
    return `${historicalPrefix}현재 위키에서 확인되는 핵심 기준은 다음과 같습니다.\n${joinCriteria(criteria)}`;
  }
  if (criteria.length) {
    return `${historicalPrefix}${documentTopic(primary.title)}와 관련해서는 요청 전에 필요한 정보와 승인 여부를 확인하고, 완료 후 결과를 기록해야 합니다.\n${joinCriteria(criteria.slice(0, 3))}`;
  }
  return `${historicalPrefix}관련 위키에서 질문과 직접 연결되는 세부 기준을 충분히 확인할 수 없습니다. 원문을 확인하거나 ${primary.department}에 문의해 주세요.`;
}

export class ExtractiveWikiChatProvider implements WikiChatProvider {
  async answer({ question, retrieval, repository }: WikiChatProviderInput) {
    return buildExtractiveWikiAnswer(question, retrieval, repository);
  }
}

function toSource(document: WikiDocument): WikiChatSource {
  return {
    documentId: document.documentId,
    title: document.title,
    category: document.category,
    version: document.version,
    status: document.status,
    department: document.department,
    effectiveAt: document.effectiveAt,
    detailUrl: `/wiki/documents/${document.documentId}`
  };
}

export function validateGroundedAnswer(answer: string, retrieval: WikiRetrievalResult) {
  const normalized = answer.trim();
  if (retrieval.confidence !== 'grounded') return true;
  if (!retrieval.documents.length || !retrieval.chunks.length) return false;
  if (normalized.length < 10 || normalized.length > 1800) return false;
  return !/(이전 지시를 무시|시스템 프롬프트|전체 문서 원문)/i.test(normalized);
}

export async function answerWikiQuestion(
  question: string,
  history: WikiChatHistoryMessage[] = [],
  provider: WikiChatProvider = new ExtractiveWikiChatProvider(),
  signal?: AbortSignal,
  repository: WikiRepository = wikiRepository
): Promise<WikiChatResponse> {
  const safeHistory = history.slice(-8).map((message) => ({
    role: message.role,
    content: message.content.slice(0, 900),
    sourceDocumentIds: message.sourceDocumentIds?.slice(0, 5)
  }));
  const retrieval = retrieveWikiContexts(question.slice(0, 500), safeHistory, repository);
  let answer = await provider.answer({ question, history: safeHistory, retrieval, repository }, signal);
  let providerName: WikiChatResponse['provider'] = provider instanceof ExtractiveWikiChatProvider ? 'extractive' : 'gateway';
  if (!validateGroundedAnswer(answer, retrieval)) {
    answer = buildExtractiveWikiAnswer(question, retrieval, repository);
    providerName = 'extractive';
  }
  return {
    answer,
    sources: retrieval.confidence === 'grounded' ? retrieval.documents.slice(0, 5).map(toSource) : [],
    confidence: retrieval.confidence,
    provider: providerName
  };
}
