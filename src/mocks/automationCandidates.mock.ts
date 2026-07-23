import type { AutomationCandidate } from '../types/workSummary';

export const automationCandidatesV2: AutomationCandidate[] = [
  { id: 'AC-001', employeeId: 'EMP-SAMPLE-001', departmentId: 'DEPT-DEV', departmentName: '가상 제품개발팀', title: '주간 현황 취합', priorityScore: 88, suitabilityScore: 92, repeatFrequency: '매주 1회', monthlyMinutes: 1080, estimatedSavingMinutes: 840, recommendationReason: '반복 주기가 일정하고 입력 항목이 표준화되어 있습니다.', reviewStatus: 'DETECTED' },
  { id: 'AC-002', departmentId: 'DEPT-INFRA', departmentName: '가상 인프라팀', title: '장비 대여 만료 알림', priorityScore: 76, suitabilityScore: 84, repeatFrequency: '매일 확인', monthlyMinutes: 540, estimatedSavingMinutes: 420, recommendationReason: '조건과 알림 대상이 명확한 규칙 기반 업무입니다.', reviewStatus: 'REVIEWING' }
];
