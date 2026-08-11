import type { NotificationItem } from '../types';

export const initialNotifications: NotificationItem[] = [
  { id: 1, type: '업무 요약 생성', title: '오늘의 업무 요약이 도착했습니다.', description: '주요 작업과 확인이 필요한 이슈를 검토하세요.', time: '방금 전', read: false, href: '/dashboard', severity: 'info' },
  { id: 2, type: '서버 자산 확인', title: '서버 자산 원본 연결이 필요합니다.', description: '자산 조사 CSV를 연결하면 인프라 현황을 표시합니다.', time: '12분 전', read: false, href: '/infrastructure', severity: 'warning' },
  { id: 3, type: '개발 오류 공유 후보', title: '배포 환경변수 오류 글을 검토해 주세요.', description: '해결 내용을 보완한 뒤 개발 지식으로 공유할 수 있습니다.', time: '35분 전', read: false, href: '/developer-support', severity: 'warning' },
  { id: 4, type: '자동화 요청 생성', title: '주간 현황 취합 자동화를 검토해 주세요.', description: '반복성과 절감 시간을 기준으로 요청이 자동 생성되었습니다.', time: '1시간 전', read: true, href: '/workspace?view=request', severity: 'normal' },
  { id: 5, type: '위키 문서 개정', title: '정보보호 기본 정책이 개정되었습니다.', description: '변경 요약과 적용일을 확인하세요.', time: '어제', read: true, href: '/wiki', severity: 'normal' }
];
