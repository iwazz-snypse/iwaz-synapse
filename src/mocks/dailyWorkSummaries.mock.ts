import type { DailySummaryItem, DailyWorkSummary } from '../types/workSummary';

export const dailyWorkSummaries: DailyWorkSummary[] = [
  {
    id: 'DWS-20260723-001',
    employeeId: 'EMP-SAMPLE-001',
    workDate: '2026-07-23',
    workdayStatus: 'WORKING',
    overallSummaryText: '가상 업무지원 화면의 일정 검토 흐름을 정리하고, 공통 상태 컴포넌트와 접근성 항목을 점검했습니다.',
    analysisCompletedAt: '2026-07-23T18:12:00+09:00',
    createdAt: '2026-07-23T18:12:00+09:00',
    updatedAt: '2026-07-23T18:12:00+09:00',
    isNew: true
  },
  {
    id: 'DWS-20260722-001',
    employeeId: 'EMP-SAMPLE-001',
    workDate: '2026-07-22',
    workdayStatus: 'WORKING',
    overallSummaryText: '가상 인프라 대시보드의 상태 표현과 위키 검색 구조를 설계했습니다.',
    analysisCompletedAt: '2026-07-22T18:08:00+09:00',
    createdAt: '2026-07-22T18:08:00+09:00',
    updatedAt: '2026-07-22T18:08:00+09:00'
  }
];

export const dailySummaryItems: DailySummaryItem[] = [
  { id: 'DSI-001', summaryId: 'DWS-20260723-001', sectionCode: 'SUMMARY', itemTypeCode: 'PRIMARY_TASK', title: '일정 후보 검토 흐름 정리', detailText: '사용자 승인 전에는 캘린더에 반영되지 않도록 Mock 상태 흐름을 정의했습니다.', durationMin: 105 },
  { id: 'DSI-002', summaryId: 'DWS-20260723-001', sectionCode: 'COMPLETED', itemTypeCode: 'UI_REVIEW', title: '공통 상태 UI 점검 완료', detailText: '로딩, 빈 상태, 오류, 권한 없음 상태를 확인했습니다.', durationMin: 70 },
  { id: 'DSI-003', summaryId: 'DWS-20260723-001', sectionCode: 'IN_PROGRESS', itemTypeCode: 'DOCUMENTATION', title: '업무 인사이트 문서화 진행', detailText: '2차 API 연동을 위한 응답 구조를 정리하고 있습니다.', durationMin: 95 },
  { id: 'DSI-004', summaryId: 'DWS-20260723-001', sectionCode: 'ISSUE', itemTypeCode: 'BLOCKER', title: '일정 출처 표기 기준 확인 필요', detailText: '회의록과 일일 요약에서 생성된 후보를 구분하는 표기 규칙을 확인했습니다.', durationMin: 24, relatedEntityId: 'ISSUE-001' },
  { id: 'DSI-005', summaryId: 'DWS-20260723-001', sectionCode: 'SCHEDULE', itemTypeCode: 'CANDIDATE', title: '업무 인사이트 검토 회의 감지', detailText: '7월 24일 14시 일정 후보가 감지되었습니다.', relatedEntityId: 'SC-001' },
  { id: 'DSI-006', summaryId: 'DWS-20260723-001', sectionCode: 'AUTOMATION', itemTypeCode: 'CANDIDATE', title: '주간 현황 취합 자동화 추천', detailText: '반복 빈도와 표준 입력 형식을 기준으로 높은 적합도가 산정되었습니다.', relatedEntityId: 'AC-001' },
  { id: 'DSI-007', summaryId: 'DWS-20260723-001', sectionCode: 'NOTE', itemTypeCode: 'AI_NOTE', title: 'AI 분석 결과 확인 필요', detailText: '이 요약은 UI 검증용 가상 데이터이며 실제 근무 평가에 사용할 수 없습니다.' }
];
