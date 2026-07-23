import type { ServerItem } from '../types';

export const servers: ServerItem[] = [
  {
    id: 1,
    name: 'SAMPLE-APP-01',
    purpose: '가상 사내 포털',
    department: '가상 인프라팀',
    owner: '김가상',
    status: 'normal',
    cpu: 34,
    memory: 58,
    disk: 46,
    network: '정상',
    checkedAt: '2분 전',
    sslExpiry: '2026-11-18',
    maintenance: '2026-08-05'
  },
  {
    id: 2,
    name: 'SAMPLE-DATA-02',
    purpose: '가상 분석 워크로드',
    department: '가상 데이터팀',
    owner: '이가상',
    status: 'warning',
    cpu: 78,
    memory: 82,
    disk: 69,
    network: '지연',
    checkedAt: '1분 전',
    sslExpiry: '2026-08-02',
    maintenance: '2026-07-30'
  },
  {
    id: 3,
    name: 'SAMPLE-EDGE-03',
    purpose: '가상 문서 처리',
    department: '가상 플랫폼팀',
    owner: '박가상',
    status: 'danger',
    cpu: 92,
    memory: 88,
    disk: 91,
    network: '응답 없음',
    checkedAt: '방금 전',
    sslExpiry: '2026-07-29',
    maintenance: '2026-07-24'
  },
  {
    id: 4,
    name: 'SAMPLE-DEV-04',
    purpose: '가상 개발 테스트',
    department: '가상 제품개발팀',
    owner: '최가상',
    status: 'normal',
    cpu: 21,
    memory: 42,
    disk: 38,
    network: '정상',
    checkedAt: '4분 전',
    sslExpiry: '2027-01-12',
    maintenance: '2026-09-02'
  }
];
