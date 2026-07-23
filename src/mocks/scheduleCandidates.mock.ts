import type { ScheduleCandidate } from '../types/workSummary';

export const scheduleCandidates: ScheduleCandidate[] = [
  {
    id: 'SC-001', employeeId: 'EMP-SAMPLE-001', title: '[샘플] 업무 인사이트 검토 회의',
    startsAt: '2026-07-24T14:00:00+09:00', endsAt: '2026-07-24T14:40:00+09:00',
    departmentName: '가상 제품개발팀', attendees: ['김가상', '박가상'],
    description: '업무 요약 화면의 항목 구성과 승인 흐름을 검토합니다.',
    evidenceSummary: '일일 업무 요약의 진행 중 작업에서 “내일 오후 2시 검토” 문맥이 구조화 요약으로 감지되었습니다.',
    source: 'DAILY_WORK_SUMMARY', duplicateRisk: 'LOW', reviewStatus: 'DETECTED'
  },
  {
    id: 'SC-002', employeeId: 'EMP-SAMPLE-003', title: '[샘플] 서비스 개선안 리뷰',
    startsAt: '2026-07-25T10:30:00+09:00', endsAt: '2026-07-25T11:30:00+09:00',
    departmentName: '가상 서비스기획팀', attendees: ['박가상', '이가상'],
    description: '회의록에서 추출된 가상 일정 후보입니다.',
    evidenceSummary: 'Mock 회의록의 결정사항에 날짜, 시간, 참석자가 명시되어 있습니다.',
    source: 'MEETING_MINUTES', duplicateRisk: 'MEDIUM', reviewStatus: 'REVIEWING'
  }
];
