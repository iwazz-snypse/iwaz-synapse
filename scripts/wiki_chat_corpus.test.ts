import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { initializeWikiRepository, wikiRepository } from '../src/features/wiki/wikiRepository';
import { retrieveWikiContexts } from '../src/features/wiki/wikiRetrieval';
import type { WikiDatasetIndex, WikiDocumentContent, WikiSearchIndex } from '../src/features/wiki/types';

const dataDirectory = resolve(process.cwd(), 'public/wiki-data');
const readJson = <T,>(filename: string) => JSON.parse(readFileSync(resolve(dataDirectory, filename), 'utf8')) as T;

const naturalQuestionCases: ReadonlyArray<readonly [string, string]> = [
  ['4.5일제 바뀐 내용이 뭐야?', 'POST-1531182472161771520'],
  ['금요일 오후 유급 신청은 어떻게 해?', 'POST-1523924980167970816'],
  ['초과근로하고 대체휴가 신청 방법 알려줘', 'POST-1523924980167970816'],
  ['다우에서 연차 신청하는 방법', 'POST-1475410206023344128'],
  ['외근이나 출장 일정을 캘린더에 어디다 등록해?', 'POST-1526749951831351296'],
  ['회사 장비 현황 조사에 뭘 제출해야 해?', 'POST-1526835413791092736'],
  ['클로드 코드 토큰 아끼는 방법', 'POST-1493147917144317952'],
  ['AI 도구 추가 지원 설문 어디서 해?', 'POST-1526438716602626048'],
  ['회사 AI 도구 사용할 때 지켜야 하는 기준', 'POST-1493116214552330240'],
  ['PCFILTER 3.1 설치 방법', 'POST-1814514'],
  ['DLP 교체 안내 찾아줘', 'POST-1814514'],
  ['NAS 인증서 오류가 나면 어떻게 해?', 'POST-1739557'],
  ['시놀로지 DMS 업데이트 때문에 언제 못 써?', 'POST-1612469'],
  ['회사 프린터 설치하는 법', 'POST-1691104'],
  ['아웃룩에 회사메일 연결하고 싶어', 'POST-1660853'],
  ['회의실 화상회의 소리가 안 나와', 'POST-1660861'],
  ['2025년 귀속 연말정산 제출 안내', 'POST-1815082'],
  ['2026년 사대보험 요율 얼마나 올랐어?', 'POST-1814024'],
  ['우리 회사 복지제도 뭐가 있어?', 'POST-1765223'],
  ['직장인 건강검진 혜택 알려줘', 'POST-1730474'],
  ['남은 연차하고 공가 이월 신청', 'POST-1807146'],
  ['연장근무 신청서 작성하는 방법', 'POST-1806744'],
  ['잔여 공가는 언제까지 써야 해?', 'POST-1516334486579777536'],
  ['올해 법정의무교육 어떻게 들어?', 'POST-1504675287923953664'],
  ['급여 지급일이 언제로 바뀌었어?', 'POST-1488777730408468480'],
  ['2026년 5월 샌드위치 휴일 언제야?', 'POST-1496681386172514304'],
  ['2026년 신년회 일정 알려줘', 'POST-1809020'],
  ['2025년 워크샵 일정', 'POST-1750926'],
  ['2026년 설 선물 배송지를 바꾸고 싶어', 'POST-1819590'],
  ['회사 부고 알림 확인', 'POST-1783780'],
  ['사내 동아리 설립 제안서는 어디에 내?', 'POST-1644848'],
  ['선택적 근로시간제 합의서 개정 내용', 'POST-1686126'],
  ['개별 KPI 언제까지 작성해?', 'POST-1701482'],
  ['레드마인 보고용 사이트 사용법', 'POST-1809238'],
  ['장비 현황 관리를 NAS 대신 다우에서 하는 방법', 'POST-1755763'],
  ['시놀로지 나스 chat 닉네임 설정', 'POST-1576527'],
];

beforeAll(() => {
  initializeWikiRepository(
    readJson<WikiDatasetIndex>('index.json'),
    readJson<Record<string, WikiDocumentContent>>('documentContents.json'),
    readJson<WikiSearchIndex>('searchIndex.json'),
  );
});

describe('actual wiki corpus retrieval evaluation', () => {
  it('retrieves every current document from its exact title', () => {
    const failures = wikiRepository.getCurrentDocuments().flatMap((document) => {
      const result = retrieveWikiContexts(document.title);
      return result.documents[0]?.documentId === document.documentId
        ? []
        : [{ title: document.title, expected: document.documentId, actual: result.documents[0]?.documentId, confidence: result.confidence }];
    });
    expect(failures).toEqual([]);
  }, 60_000);

  it.each(naturalQuestionCases)('connects natural question to its evidence: %s', (question, expectedDocumentId) => {
    const result = retrieveWikiContexts(question);
    expect(result.confidence, JSON.stringify({ rewrite: result.rewrite, scores: result.scores })).toBe('grounded');
    expect(result.documents.slice(0, 3).map((document) => document.documentId)).toContain(expectedDocumentId);
  });
});
