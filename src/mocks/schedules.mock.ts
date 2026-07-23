import type { ScheduleItem } from '../types';

export const schedules: ScheduleItem[] = [
  {
    id: 1,
    title: '[샘플] 제품 스프린트 리뷰',
    date: '2026-07-23',
    time: '10:00–11:00',
    department: '가상 제품개발팀',
    type: '회의',
    attendees: ['김가상', '이가상', '박가상'],
    description: '이번 스프린트 결과와 다음 우선순위를 검토합니다.',
    status: '확정'
  },
  {
    id: 2,
    title: '[샘플] 데이터 플랫폼 점검',
    date: '2026-07-24',
    time: '19:00–20:00',
    department: '가상 인프라팀',
    type: '점검',
    attendees: ['최가상', '정가상'],
    description: '읽기 전용 점검 일정입니다. 실제 시스템과 연결되지 않습니다.',
    status: '확정'
  },
  {
    id: 3,
    title: '[Mock 분석] 고객 피드백 정리 회의',
    date: '2026-07-25',
    time: '14:00–14:40',
    department: '가상 서비스기획팀',
    type: 'AI 추출',
    attendees: ['윤가상', '한가상'],
    description: '회의록 텍스트에서 추출된 가상 일정 후보입니다.',
    status: '승인 대기'
  }
];

export const calendarDays = [
  { day: '월 20', events: ['팀 주간회의'] },
  { day: '화 21', events: ['신규 입사 안내'] },
  { day: '수 22', events: ['서버 점검 사전회의'] },
  { day: '목 23', events: ['스프린트 리뷰', '보안교육'] },
  { day: '금 24', events: ['데이터 플랫폼 점검'] }
];
