import type { NotificationItem } from '../types';

export const initialNotifications: NotificationItem[] = [
  { id: 1, type: '새로운 일일 업무 요약 생성', title: '오늘의 AI 업무 요약이 도착했습니다.', description: '주요 작업, 이슈와 일정 후보를 확인하세요.', time: '방금 전', read: false, href: '/dashboard', severity: 'info' },
  { id: 2, type: '일정 후보 확인 요청', title: '[샘플] 업무 인사이트 검토 회의', description: 'DAILY_WORK_SUMMARY에서 일정 후보가 감지되었습니다.', time: '8분 전', read: false, href: '/schedule', severity: 'warning' },
  { id: 3, type: '서버 오류 로그 발생', title: '[샘플] 문서 처리 서버 응답 오류', description: '가상 서버 SAMPLE-EDGE-03의 구조화 로그를 확인하세요.', time: '12분 전', read: false, href: '/infrastructure', severity: 'danger' },
  { id: 4, type: '개발 오류 공유 후보 생성', title: '[샘플] 상태 필터 오류 공유 후보', description: '민감정보를 확인한 후 개발 지식 등록 여부를 검토하세요.', time: '35분 전', read: false, href: '/developer-support', severity: 'warning' },
  { id: 5, type: '자동화 후보 추천', title: '[샘플] 주간 현황 취합 자동화 추천', description: '적합도 92점의 가상 자동화 후보가 감지되었습니다.', time: '1시간 전', read: true, href: '/ai-workspace', severity: 'normal' },
  { id: 6, type: '위키 문서 개정', title: '[샘플] 정보보호 가이드 개정', description: '가상 문서 v1.4가 게시되었습니다.', time: '어제', read: true, href: '/wiki', severity: 'normal' }
];
