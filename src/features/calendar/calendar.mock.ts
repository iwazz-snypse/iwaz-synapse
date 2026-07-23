import type { CalendarEvent } from './types';

const createdAt = '2026-07-01T09:00:00+09:00';

export const initialCalendarEvents: CalendarEvent[] = [
  {
    id: 'EVT-001', title: '[샘플] 제품 스프린트 리뷰', description: '이번 스프린트 결과와 다음 우선순위를 검토합니다.',
    startAt: '2026-07-23T10:00:00+09:00', endAt: '2026-07-23T11:00:00+09:00', allDay: false,
    eventType: 'MEETING', source: 'MANUAL', status: 'CONFIRMED', visibility: 'DEPARTMENT',
    departmentId: 'DEPT-DEV', departmentName: '가상 제품개발팀', organizerId: 'EMP-SAMPLE-001', organizerName: '김가상',
    participantNames: ['김가상', '이가상', '박가상'], location: '가상 회의실 A', createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-002', title: '[샘플] 데이터 플랫폼 점검', description: '가상 인프라 점검 일정입니다.',
    startAt: '2026-07-24T19:00:00+09:00', endAt: '2026-07-24T20:00:00+09:00', allDay: false,
    eventType: 'INFRASTRUCTURE', source: 'INFRASTRUCTURE_LOG', status: 'CONFIRMED', visibility: 'COMPANY',
    departmentId: 'DEPT-INFRA', departmentName: '가상 인프라팀', organizerName: '이가상',
    participantNames: ['이가상'], sourceSummaryId: 'LOG-SAMPLE-001', createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-003', title: '[샘플] 연구과제 제출 마감', description: '월말 연구과제 결과 문서 제출 기한입니다.',
    startAt: '2026-07-27', endAt: '2026-07-27', allDay: true,
    eventType: 'DEADLINE', source: 'SYSTEM', status: 'CONFIRMED', visibility: 'COMPANY',
    departmentId: 'DEPT-RND', departmentName: '가상 연구부', organizerName: '시스템', createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-004', title: '[샘플] 하반기 서비스 집중 개발', description: '여러 날짜에 걸친 프로젝트 일정 예시입니다.',
    startAt: '2026-07-20', endAt: '2026-07-24', allDay: true,
    eventType: 'PROJECT', source: 'MANUAL', status: 'CONFIRMED', visibility: 'DEPARTMENT',
    departmentId: 'DEPT-DEV', departmentName: '가상 제품개발팀', organizerId: 'EMP-SAMPLE-001', organizerName: '김가상',
    participantNames: ['김가상', '박가상'], createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-005', title: '[샘플] 개인 집중 업무', description: '현재 사용자에게만 표시되는 비공개 일정입니다.',
    startAt: '2026-07-23T13:00:00+09:00', endAt: '2026-07-23T14:30:00+09:00', allDay: false,
    eventType: 'ETC', source: 'MANUAL', status: 'CONFIRMED', visibility: 'PRIVATE',
    organizerId: 'EMP-SAMPLE-001', organizerName: '김가상', participantIds: ['EMP-SAMPLE-001'], participantNames: ['김가상'],
    createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-006', title: '[샘플] 전사 보안 교육', description: '전 임직원 대상 온라인 교육입니다.',
    startAt: '2026-07-23T15:00:00+09:00', endAt: '2026-07-23T16:00:00+09:00', allDay: false,
    eventType: 'ADMIN', source: 'SYSTEM', status: 'CONFIRMED', visibility: 'COMPANY',
    organizerName: '가상 경영지원부', location: '온라인', createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-007', title: '[샘플] 주간 현황 취합 자동화 검토', description: '자동화 후보 검토 회의입니다.',
    startAt: '2026-07-23T16:30:00+09:00', endAt: '2026-07-23T17:00:00+09:00', allDay: false,
    eventType: 'AUTOMATION', source: 'DAILY_WORK_SUMMARY', status: 'PENDING_REVIEW', visibility: 'DEPARTMENT',
    departmentId: 'DEPT-DEV', departmentName: '가상 제품개발팀', organizerId: 'EMP-SAMPLE-001', organizerName: '김가상',
    participantNames: ['김가상'], sourceSummaryId: 'DWS-20260723-001', createdAt, updatedAt: createdAt
  },
  {
    id: 'EVT-008', title: '[샘플] 취소된 회의', description: '취소 상태 표시를 확인하기 위한 일정입니다.',
    startAt: '2026-07-23T17:30:00+09:00', endAt: '2026-07-23T18:00:00+09:00', allDay: false,
    eventType: 'MEETING', source: 'MANUAL', status: 'CANCELLED', visibility: 'DEPARTMENT',
    departmentId: 'DEPT-DEV', departmentName: '가상 제품개발팀', organizerId: 'EMP-SAMPLE-001', organizerName: '김가상',
    createdAt, updatedAt: createdAt
  }
];

export const calendarDepartments = [
  { id: 'ALL', name: '전체 부서' },
  { id: 'DEPT-DEV', name: '가상 제품개발팀' },
  { id: 'DEPT-RND', name: '가상 연구부' },
  { id: 'DEPT-ADMIN', name: '가상 경영지원부' },
  { id: 'DEPT-INFRA', name: '가상 인프라팀' }
];

