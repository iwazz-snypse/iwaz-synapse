export const dashboardMetrics = [
  { label: '정상 서버', value: 14, change: '전체의 82%', tone: 'normal' },
  { label: '주의 서버', value: 2, change: '확인 필요', tone: 'warning' },
  { label: '위험 서버', value: 1, change: '즉시 조치', tone: 'danger' },
  { label: '승인 대기', value: 3, change: '회의록 일정', tone: 'info' }
] as const;

export const dashboardAlerts = [
  { id: 1, title: '[샘플] 데이터 허브 SSL 인증서 만료 예정', meta: 'D-7 · 인프라운영팀', severity: 'danger' },
  { id: 2, title: '[샘플] 분석 서버 정기 점검 안내', meta: '오늘 19:00 · 개발플랫폼팀', severity: 'warning' },
  { id: 3, title: '[샘플] 전사 보안교육 수강 마감', meta: 'D-3 · 경영지원팀', severity: 'info' }
] as const;

export const dashboardAutomation = [
  { title: '주간 현황 취합', department: '가상 전략기획팀', score: 92, saved: '월 18시간' },
  { title: '장비 대여 알림', department: '가상 인프라팀', score: 84, saved: '월 9시간' }
];
