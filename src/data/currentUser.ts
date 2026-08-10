export const currentUser = {
  id: 'current-user',
  name: '김가상',
  displayName: '김가상 선임',
  requesterName: '사용자',
  department: '제품개발팀',
  position: '선임',
  role: '개발 직군',
  email: 'kim.gasang@iwaz.co.kr',
  responsibility: '서비스 개발 및 업무 개선',
  wikiAccess: '사내 위키 전체',
  assignedServerIds: ['asset-65', 'asset-66', 'asset-218']
} as const;

export const recentWikiQuestions = [
  { id: 'WQ-001', question: '연차와 연장근무는 그룹웨어에서 어떻게 신청하나요?', askedAt: '2026-08-05T16:40:00+09:00', sourceDocumentIds: ['WORK-OVERTIME-2026-2.0'] },
  { id: 'WQ-002', question: '전사 자산과 장비 현황 조사 기준을 알려주세요.', askedAt: '2026-08-04T10:15:00+09:00', sourceDocumentIds: ['INFRA-ASSET-AUDIT-2026-2.0'] }
];
