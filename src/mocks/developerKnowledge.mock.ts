import type { DeveloperPost } from '../types';

export const developerPosts: DeveloperPost[] = [
  {
    id: 1,
    title: '[샘플] 비동기 요청 중복 실행 방지',
    errorType: '동시성',
    stack: ['React', 'TypeScript'],
    project: '가상 사내 포털',
    message: '동일 버튼을 빠르게 클릭하면 요청이 중복되는 현상',
    cause: '처리 중 상태를 UI와 이벤트 핸들러가 함께 확인하지 않았습니다.',
    solution: '처리 시작 시 버튼을 비활성화하고 완료 시 상태를 복원합니다.',
    code: `const handleSubmit = async () => {\n  if (isSubmitting) return;\n  setIsSubmitting(true);\n  try { await runMockTask(); }\n  finally { setIsSubmitting(false); }\n};`,
    author: '김가상',
    date: '2026-07-21',
    review: '검수 완료',
    tags: ['frontend', 'async'],
    visibility: '개발 직군',
    resolved: true,
    favorite: true
  },
  {
    id: 2,
    title: '[샘플] 날짜 표시 기준 불일치 해결',
    errorType: '날짜/시간',
    stack: ['Java', 'React'],
    project: '가상 일정 시스템',
    message: '사용자 화면과 서버 로그의 날짜가 하루 차이 나는 현상',
    cause: 'UTC 데이터와 로컬 시간 변환 기준이 혼재했습니다.',
    solution: '저장 기준을 UTC로 통일하고 UI에서 Asia/Seoul 기준으로 표시합니다.',
    code: `const formatter = new Intl.DateTimeFormat('ko-KR', {\n  timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short'\n});`,
    author: '이가상',
    date: '2026-07-18',
    review: '검수 대기',
    tags: ['timezone', 'backend'],
    visibility: '개발 직군',
    resolved: true,
    favorite: false
  },
  {
    id: 3,
    title: '[샘플] 검색 결과 빈 상태 처리',
    errorType: '사용자 경험',
    stack: ['React'],
    project: '가상 지식 허브',
    message: '검색 결과가 없을 때 빈 화면만 표시되는 현상',
    cause: '정상 응답과 빈 응답 상태를 구분하지 않았습니다.',
    solution: '검색어를 유지하고 재검색 행동을 안내하는 EmptyState를 제공합니다.',
    code: `{results.length === 0 ? <EmptyState /> : <ResultList items={results} />}`,
    author: '박가상',
    date: '2026-07-15',
    review: '검수 완료',
    tags: ['ux', 'empty-state'],
    visibility: '전사',
    resolved: true,
    favorite: false
  }
];
