import type { WikiDocument } from '../types';

export const wikiDocuments: WikiDocument[] = [
  {
    id: 1,
    title: '[샘플] 사내 정보보호 기본 가이드',
    category: '사내 규정',
    summary: '업무 기기와 문서 취급 시 지켜야 할 가상의 기본 원칙을 안내합니다.',
    tags: ['보안', '필수'],
    department: '가상 경영지원팀',
    visibility: '전사',
    version: 'v1.4',
    revisedAt: '2026-07-18',
    body: '이 문서는 화면 검증을 위한 샘플이며 실제 아이와즈의 규정이 아닙니다. 실제 규정 원문은 백엔드·권한 연동 단계에서 승인된 문서로 대체해야 합니다.'
  },
  {
    id: 2,
    title: '[샘플] 개발 환경 시작하기',
    category: '개발',
    summary: '가상 개발 프로젝트의 공통 환경 구성 흐름을 소개합니다.',
    tags: ['온보딩', '개발'],
    department: '가상 제품개발팀',
    visibility: '개발 직군',
    version: 'v2.1',
    revisedAt: '2026-07-16',
    body: '실제 저장소 주소, API 키, 고객 정보는 포함하지 않습니다. 이 문서는 UI 프로토타입용 가상 콘텐츠입니다.'
  },
  {
    id: 3,
    title: '[샘플] 회의록 작성 체크리스트',
    category: '경영지원',
    summary: '결정사항과 담당자, 기한을 빠짐없이 기록하기 위한 샘플 체크리스트입니다.',
    tags: ['회의', '업무'],
    department: '가상 전략기획팀',
    visibility: '전사',
    version: 'v1.0',
    revisedAt: '2026-07-12',
    body: '회의 목적, 참석자, 결정 사항, 후속 업무와 완료 기한을 구분해 기록합니다.'
  },
  {
    id: 4,
    title: '[샘플] 인프라 점검 보고 절차',
    category: '인프라',
    summary: '정기 점검 전후 확인할 가상 보고 항목을 정리합니다.',
    tags: ['서버', '점검'],
    department: '가상 인프라팀',
    visibility: '담당 부서',
    version: 'v1.7',
    revisedAt: '2026-07-09',
    body: '실제 서버명, IP 주소, 접근 계정은 문서에 기록하지 않는다는 가상 보안 원칙을 포함합니다.'
  }
];

export const wikiCategories = ['전체', '사내 규정', '경영지원', '개발', '인프라', '프로젝트', '신입사원 안내'];
