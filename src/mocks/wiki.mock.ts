import type { WikiDocument } from '../types';

export const wikiDocuments: WikiDocument[] = [
  { id: 1, title: '정보보호 기본 규정', category: '보안', summary: '업무 기기와 사내 정보의 기본 취급 원칙을 안내합니다.', tags: ['보안', '필수'], department: '경영지원팀', visibility: '전사', version: 'v1.4', revisedAt: '2026-07-18', effectiveAt: '2026-08-01', status: '게시', author: '정보보호 담당자', changedSummary: '외부 저장매체 사용 절차를 보완했습니다.', relatedDocumentIds: [3, 6], attachmentNames: ['정보보호_점검표.pdf'], body: '업무 정보는 승인된 저장소와 협업 도구에서만 처리합니다. 계정은 개인별로 사용하고 접근 권한은 업무 범위에 맞게 관리합니다.' },
  { id: 2, title: '개발 환경 구성 안내', category: '매뉴얼', summary: '공통 개발 도구와 저장소 접근 절차를 정리합니다.', tags: ['온보딩', '개발'], department: '제품개발팀', visibility: '개발 직군', version: 'v2.1', revisedAt: '2026-07-16', effectiveAt: '2026-07-16', status: '게시', author: '개발환경 담당자', changedSummary: 'Node.js 지원 버전과 환경변수 관리 기준을 갱신했습니다.', relatedDocumentIds: [1], attachmentNames: ['개발환경_체크리스트.pdf'], body: '프로젝트별 README와 환경변수 예시를 먼저 확인합니다. 비밀값은 저장소에 커밋하지 않고 승인된 비밀 관리 수단을 사용합니다.' },
  { id: 3, title: '서버 자산 정보 관리 지침', category: '매뉴얼', summary: '서버 자산 정보와 운영 상태를 관리하는 기준입니다.', tags: ['서버', '자산'], department: '인프라팀', visibility: '담당 부서', version: 'v1.7', revisedAt: '2026-07-09', effectiveAt: '2026-07-15', status: '게시', author: '인프라 담당자', changedSummary: 'GPU 자원 상태와 사용자 기록 항목을 추가했습니다.', relatedDocumentIds: [1], attachmentNames: [], body: '자산 상태와 운영 상태를 분리해 기록합니다. IP, MAC, 시리얼 등 식별 정보는 화면 표시 시 마스킹합니다.' },
  { id: 4, title: '사내 포털 개편 안내', category: '공지', summary: '업무지원 포털의 메뉴와 주요 기능 변경 사항을 안내합니다.', tags: ['포털', '안내'], department: '제품개발팀', visibility: '전사', version: 'v1.0', revisedAt: '2026-08-05', effectiveAt: '2026-08-05', status: '게시', author: '포털 운영자', changedSummary: '인프라, 위키, 개발 지원, 워크스페이스 메뉴를 재구성했습니다.', relatedDocumentIds: [2, 3], attachmentNames: [], body: '업무지원 기능을 목적별로 빠르게 찾을 수 있도록 메뉴 구조를 재정비했습니다. 기존 업무 데이터는 각 기능의 연결 정책에 따라 순차 반영됩니다.' },
  { id: 5, title: '신규 입사자 첫 주 안내', category: '온보딩', summary: '계정 발급부터 필수 교육까지 첫 주 절차를 정리합니다.', tags: ['입사', '계정'], department: '경영지원팀', visibility: '전사', version: 'v1.2', revisedAt: '2026-07-28', effectiveAt: '2026-08-01', status: '게시', author: '인사 담당자', changedSummary: '개발 직군 저장소 접근 신청 절차를 추가했습니다.', relatedDocumentIds: [2, 7], attachmentNames: ['입사자_체크리스트.pdf'], body: '첫 근무일에 업무 계정과 협업 도구 접근 권한을 확인합니다. 직군별 필수 교육과 장비 수령 확인은 첫 주 안에 완료합니다.' },
  { id: 6, title: '계정 및 접근 권한 관리 규정', category: '규정', summary: '업무 시스템 계정의 신청, 변경과 회수 기준을 안내합니다.', tags: ['계정', '권한'], department: '정보보호팀', visibility: '전사', version: 'v2.0', revisedAt: '2026-07-24', effectiveAt: '2026-08-01', status: '게시', author: '권한관리 담당자', changedSummary: '퇴직·부서 이동 시 권한 회수 기한을 명확히 했습니다.', relatedDocumentIds: [1, 5], attachmentNames: [], body: '접근 권한은 최소 권한 원칙에 따라 신청하고 부서장 또는 시스템 담당자의 승인을 받습니다. 업무 변경 시 불필요한 권한은 즉시 회수합니다.' },
  { id: 7, title: '법인카드 사용 및 정산 안내', category: '경영지원', summary: '법인카드 사용 가능 범위와 증빙 제출 방법을 설명합니다.', tags: ['정산', '법인카드'], department: '경영지원팀', visibility: '전사', version: 'v1.6', revisedAt: '2026-07-20', effectiveAt: '2026-07-25', status: '게시', author: '재무 담당자', changedSummary: '온라인 결제 증빙 제출 예시를 추가했습니다.', relatedDocumentIds: [5], attachmentNames: ['법인카드_정산양식.xlsx'], body: '업무 목적의 승인된 비용에만 법인카드를 사용합니다. 결제 후 영수증과 사용 목적을 정산 마감 전까지 제출합니다.' }
];

export const wikiCategories = ['전체', '공지', '규정', '매뉴얼', '온보딩', '경영지원', '보안', '기타'];

export const knowledgeAnswers: Record<string, { answer: string; sourceIds: number[] }> = {
  보안: { answer: '업무 정보는 승인된 저장소에서 처리하고, 계정과 접근 권한은 개인별 업무 범위에 맞게 관리해야 합니다.', sourceIds: [1] },
  개발: { answer: '개발 환경을 구성할 때 프로젝트 README와 환경변수 예시를 먼저 확인하고 비밀값은 저장소에 커밋하지 않습니다.', sourceIds: [2] },
  서버: { answer: '서버 정보는 자산 상태와 운영 상태를 구분해 관리하며 식별 정보는 화면에서 마스킹합니다.', sourceIds: [3] }
};
