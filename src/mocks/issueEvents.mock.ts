import type { IssueEvent } from '../types/workSummary';

export const issueEvents: IssueEvent[] = [
  { id: 'ISSUE-001', employeeId: 'EMP-SAMPLE-001', issueTypeCode: 'WORKFLOW_RULE', title: '일정 출처 표기 기준 확인 필요', detailText: 'DAILY_WORK_SUMMARY와 MEETING_MINUTES 후보가 동일한 일정으로 감지될 가능성을 검토해야 합니다.', durationMin: 24, occurredAt: '2026-07-23T14:26:00+09:00', severity: 'WARN', status: 'CHECKING' },
  { id: 'ISSUE-002', employeeId: 'EMP-SAMPLE-001', issueTypeCode: 'DEVELOPMENT_ERROR', title: '상태 필터 초기화 처리 누락', detailText: '가상 UI 테스트에서 필터 초기화 시 태그 값이 남는 문제가 감지되었습니다.', durationMin: 18, occurredAt: '2026-07-23T16:12:00+09:00', severity: 'ERROR', status: 'RESOLVED' }
];
