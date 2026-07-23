export const suggestedQuestions = [
  '회의 일정 등록 절차를 알려줘',
  '신입사원 필수 안내 문서를 찾아줘',
  '서버 점검 보고서 작성 방법은?'
];

export const mockAiAnswer = {
  answer: '샘플 회의록 체크리스트에 따르면 결정사항, 담당자, 완료 기한을 구분해 기록하는 것이 좋습니다.',
  sources: [
    { title: '[샘플] 회의록 작성 체크리스트', version: 'v1.0' },
    { title: '[샘플] 사내 정보보호 기본 가이드', version: 'v1.4' }
  ]
};

export const automationCandidates = [
  { id: 1, name: '주간 현황 취합', fit: 92, priority: 88, saved: '월 18시간', reason: '반복 주기가 일정하고 입력 형식이 표준화되어 있습니다.', status: '검토 대기' },
  { id: 2, name: '장비 대여 만료 알림', fit: 84, priority: 76, saved: '월 9시간', reason: '조건과 알림 대상이 명확한 규칙 기반 업무입니다.', status: '초기 검토' }
];
