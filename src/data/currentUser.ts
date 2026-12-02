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

// 실제 질의 이력 API가 연결되기 전에는 존재하지 않는 문서 ID를 만들지 않는다.
export const recentWikiQuestions: Array<{ id: string; question: string; askedAt: string; sourceDocumentIds: string[] }> = [];
