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
  { id: 'WQ-001', question: '서버 자산 상태와 운영 상태는 어떻게 구분하나요?', askedAt: '2026-08-05T16:40:00+09:00', sourceDocumentIds: [3] },
  { id: 'WQ-002', question: '개발 환경변수의 비밀값은 어디에서 관리하나요?', askedAt: '2026-08-04T10:15:00+09:00', sourceDocumentIds: [2] }
];
