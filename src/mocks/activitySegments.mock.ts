import type { ActivitySegment } from '../types/workSummary';

export const activitySegments: ActivitySegment[] = [
  { id: 'AS-001', employeeId: 'EMP-SAMPLE-001', startedAt: '2026-07-23T09:10:00+09:00', endedAt: '2026-07-23T10:55:00+09:00', durationMin: 105, activityCategoryCode: 'PLANNING', label: '기획·검토', description: '일정 후보 승인 흐름 검토' },
  { id: 'AS-002', employeeId: 'EMP-SAMPLE-001', startedAt: '2026-07-23T11:05:00+09:00', endedAt: '2026-07-23T12:15:00+09:00', durationMin: 70, activityCategoryCode: 'DEVELOPMENT', label: '개발', description: '공통 상태 컴포넌트 보완' },
  { id: 'AS-003', employeeId: 'EMP-SAMPLE-001', startedAt: '2026-07-23T13:20:00+09:00', endedAt: '2026-07-23T14:50:00+09:00', durationMin: 90, activityCategoryCode: 'MEETING', label: '회의·협업', description: '가상 제품개발팀 리뷰' },
  { id: 'AS-004', employeeId: 'EMP-SAMPLE-001', startedAt: '2026-07-23T15:10:00+09:00', endedAt: '2026-07-23T16:45:00+09:00', durationMin: 95, activityCategoryCode: 'DOCUMENTATION', label: '문서화', description: 'API 연동 항목 정리' },
  { id: 'AS-005', employeeId: 'EMP-SAMPLE-001', startedAt: '2026-07-23T17:00:00+09:00', endedAt: '2026-07-23T17:48:00+09:00', durationMin: 48, activityCategoryCode: 'SUPPORT', label: '지원·기타', description: '이슈 확인과 후속 작업 정리' }
];
