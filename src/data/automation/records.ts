import type { AutomationCandidateRecord, AutomationRequestRecord } from '../../types/workspace';

export const initialAutomationCandidates: AutomationCandidateRecord[] = [
  { id: 'AC-001', name: '반복 빌드 결과 정리', evidence: '최근 업무일에 동일한 빌드 확인과 결과 기록이 4회 반복되었습니다.', project: '사내 포털 개편', activityType: '빌드', activityIds: ['WA-0805-02', 'WA-0804-02', 'WA-0802-02'], repeatFrequency: '업무일 평균 4회', currentMinutes: 120, estimatedSavingMinutes: 80, difficulty: '낮음', risk: '낮음', priority: '높음', recommendation: '빌드 결과와 오류 항목을 정해진 형식으로 취합', detectedAt: '2026-08-05', status: '검토 대기' },
  { id: 'AC-002', name: '서버 작업 완료 확인', evidence: '서버 상태와 담당자 확인 작업이 여러 업무일에 반복되었습니다.', project: '서버 자원 현황', activityType: '서버 확인', activityIds: ['WA-0805-06', 'WA-0803-02'], repeatFrequency: '업무일 평균 6회', currentMinutes: 110, estimatedSavingMinutes: 65, difficulty: '보통', risk: '보통', priority: '높음', recommendation: '상태 조건을 기준으로 완료 항목과 확인 필요 항목을 분류', detectedAt: '2026-08-05', status: '요청 전환' },
  { id: 'AC-003', name: '검사 결과 취합', evidence: '화면과 라우트 검사 결과를 반복해 정리하고 있습니다.', project: '사내 포털 개편', activityType: '테스트', activityIds: ['WA-0805-05', 'WA-0803-03', 'WA-0731-02'], repeatFrequency: '변경 시 평균 5회', currentMinutes: 145, estimatedSavingMinutes: 90, difficulty: '보통', risk: '낮음', priority: '보통', recommendation: '검사 결과와 실패 원인을 한 보고서로 취합', detectedAt: '2026-08-05', status: '검토 대기' },
  { id: 'AC-004', name: '보고서 초안 작성', evidence: '활동 분류와 업무 개선안 문서 작성이 정기적으로 반복되었습니다.', project: '업무 분석', activityType: '문서 작성', activityIds: ['WA-0805-07', 'WA-0802-01'], repeatFrequency: '주 3회', currentMinutes: 150, estimatedSavingMinutes: 75, difficulty: '낮음', risk: '낮음', priority: '보통', recommendation: '활동 집계값을 기준으로 일일 보고서 초안을 구성', detectedAt: '2026-08-05', status: '검토 대기' },
  { id: 'AC-005', name: '주간 업무 결과 취합', evidence: '주간 활동 결과를 같은 문서 양식으로 옮기는 작업이 매주 반복되었습니다.', project: '업무 분석', activityType: '문서 작성', activityIds: ['WA-0730-01'], repeatFrequency: '주 1회', currentMinutes: 120, estimatedSavingMinutes: 95, difficulty: '낮음', risk: '낮음', priority: '보통', recommendation: '업무 활동 결과를 프로젝트별로 집계해 주간 문서 초안을 구성', detectedAt: '2026-07-18', status: '요청 전환' }
];

export const initialAutomationRequests: AutomationRequestRecord[] = [
  { id: 'AR-001', candidateId: 'AC-002', name: '서버 작업 완료 확인', requester: '사용자', department: '제품개발팀', project: '서버 자원 현황', currentProcess: '서버별 상태를 열어 작업 완료 여부와 담당자를 확인합니다.', repeatFrequency: '업무일 평균 6회', problem: '여러 서버를 반복해서 확인해야 하며 누락 가능성이 있습니다.', expectedEffect: '확인 필요 서버를 우선 제시하고 결과 기록 시간을 줄입니다.', estimatedSavingMinutes: 65, priority: '높음', attachments: [], assignee: '자동화 담당자', status: '분석 중', reviewComment: '상태 판정 기준과 완료 조건을 확인하고 있습니다.', createdAt: '2026-08-04', updatedAt: '2026-08-05', history: [
    { id: 'RH-001', occurredAt: '2026-08-04T15:10:00+09:00', type: '상태 변경', from: '', to: '접수', detail: '요청이 접수되었습니다.' },
    { id: 'RH-002', occurredAt: '2026-08-05T09:30:00+09:00', type: '담당자 변경', from: '담당자 미지정', to: '자동화 담당자', detail: '분석 담당자가 지정되었습니다.' },
    { id: 'RH-003', occurredAt: '2026-08-05T09:35:00+09:00', type: '상태 변경', from: '접수', to: '분석 중', detail: '요청 분석을 시작했습니다.' }
  ], executions: [] },
  { id: 'AR-002', candidateId: 'AC-005', name: '주간 업무 결과 취합', requester: '사용자', department: '제품개발팀', project: '업무 분석', currentProcess: '프로젝트별 작업 결과를 모아 문서 양식에 옮깁니다.', repeatFrequency: '주 1회', problem: '취합 형식이 같지만 수작업 시간이 반복됩니다.', expectedEffect: '활동 결과를 기준으로 문서 초안과 항목별 합계를 구성합니다.', estimatedSavingMinutes: 95, priority: '보통', attachments: ['업무결과_양식.xlsx'], assignee: '자동화 담당자', status: '적용 완료', reviewComment: '적용 결과를 확인했으며 다음 실행부터 실패 항목을 별도 표시합니다.', createdAt: '2026-07-18', updatedAt: '2026-08-04', history: [
    { id: 'RH-101', occurredAt: '2026-07-18T10:00:00+09:00', type: '상태 변경', from: '', to: '접수', detail: '요청이 접수되었습니다.' },
    { id: 'RH-102', occurredAt: '2026-07-22T14:00:00+09:00', type: '상태 변경', from: '분석 중', to: '설계 중', detail: '처리 절차 설계를 시작했습니다.' },
    { id: 'RH-103', occurredAt: '2026-07-28T11:00:00+09:00', type: '상태 변경', from: '개발 중', to: '테스트 중', detail: '처리 결과 검증을 요청했습니다.' },
    { id: 'RH-104', occurredAt: '2026-08-04T16:20:00+09:00', type: '상태 변경', from: '테스트 중', to: '적용 완료', detail: '검증 결과를 반영하고 적용을 완료했습니다.' }
  ], executions: [
    { id: 'EX-001', executedAt: '2026-08-04T17:00:00+09:00', target: '주간 업무 기록', totalCount: 42, successCount: 41, failedCount: 1, automatedMinutes: 7, manualEstimatedMinutes: 102, savedMinutes: 95, outputs: ['주간업무결과_2026-08-04.xlsx'], failureReason: '프로젝트 코드가 없는 기록 1건', followUp: '프로젝트 미지정 기록을 확인 목록에 포함합니다.' }
  ] }
];
