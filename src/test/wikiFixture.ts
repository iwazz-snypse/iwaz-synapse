import type { WikiDatasetIndex, WikiDocumentContent, WikiDocumentRecord, WikiSearchIndex } from '../features/wiki/types';

type Seed = Pick<WikiDocumentRecord, 'documentId' | 'versionGroupId' | 'title' | 'category' | 'department' | 'publishedAt' | 'version' | 'status' | 'supersedesId'> & {
  text: string;
};

const seeds: Seed[] = [
  { documentId: 'WORK-OVERTIME-2024-1.0', versionGroupId: 'WORK-OVERTIME', title: '연차·연장근무 신청 안내', category: '인사·노무', department: '인사운영', publishedAt: '2024-03-02', version: '1.0', status: 'SUPERSEDED', supersedesId: null, text: '연차와 연장근무는 다우오피스 그룹웨어에서 휴가 유형과 신청일, 사유를 입력한 뒤 결재를 상신합니다. 승인 상태를 반드시 확인합니다.' },
  { documentId: 'WORK-OVERTIME-2025-1.1', versionGroupId: 'WORK-OVERTIME', title: '연차·연장근무 신청 절차 변경', category: '인사·노무', department: '인사운영', publishedAt: '2025-04-02', version: '1.1', status: 'SUPERSEDED', supersedesId: 'WORK-OVERTIME-2024-1.0', text: '다우오피스 휴가 메뉴에서 연차 신청 후 승인 여부를 확인합니다. 연장근무는 근무일과 예상 시간을 함께 입력합니다.' },
  { documentId: 'WORK-OVERTIME-2026-2.0', versionGroupId: 'WORK-OVERTIME', title: '연차·연장근무 그룹웨어 신청 방법', category: '인사·노무', department: '인사운영', publishedAt: '2026-07-27', version: '2.0', status: 'CURRENT', supersedesId: 'WORK-OVERTIME-2025-1.1', text: '다우오피스 연차신청방법 안내입니다. 그룹웨어 휴가 메뉴에서 휴가 유형, 신청일과 사유를 입력하고 전자결재를 상신합니다. 연장근무도 사전에 신청합니다.' },
  { documentId: 'HR-LEGAL-TRAINING-2024-1.0', versionGroupId: 'LEGAL-TRAINING', title: '2024년 법정의무교육 실시 안내', category: '인사·노무', department: '인사운영', publishedAt: '2024-05-10', version: '1.0', status: 'SUPERSEDED', supersedesId: null, text: '2024년 법정의무교육의 교육 대상과 이수 기간, 수료 확인 절차를 안내합니다. 지정된 기간 안에 모든 과정을 이수합니다.' },
  { documentId: 'HR-LEGAL-TRAINING-2026-2.0', versionGroupId: 'LEGAL-TRAINING', title: '2026년 법정의무교육 실시 안내', category: '인사·노무', department: '인사운영', publishedAt: '2026-05-10', version: '2.0', status: 'CURRENT', supersedesId: 'HR-LEGAL-TRAINING-2024-1.0', text: '2026년 법정의무교육의 교육 대상과 이수 기간, 수료 확인 절차를 안내합니다. 교육 사이트에서 과정을 완료하고 수료 여부를 확인합니다.' },
  { documentId: 'INFRA-ASSET-AUDIT-2026-2.0', versionGroupId: 'ASSET', title: '2026년 전사 자산 및 장비 현황 조사', category: '장비·인프라', department: 'IT지원', publishedAt: '2026-07-15', version: '2.0', status: 'CURRENT', supersedesId: null, text: '전사 자산과 업무 장비 현황 조사입니다. 노트북, 모니터와 서버의 자산 번호, 사용자, 위치를 확인하여 담당자에게 제출합니다.' },
  { documentId: 'MANUAL-CALENDAR-2026-1.0', versionGroupId: 'CALENDAR', title: '다우오피스 캘린더 외근·출장·회의 일정 등록', category: '업무 가이드', department: '경영지원', publishedAt: '2026-07-15', version: '1.0', status: 'CURRENT', supersedesId: null, text: '외근과 출장, 회의 일정은 다우오피스 캘린더에 등록하고 참석자와 시간, 장소를 지정하여 전직원과 공유합니다.' },
  { documentId: 'MANUAL-AI-TOKEN-2026-1.0', versionGroupId: 'AI-TOKEN', title: 'AI 개발 도구 토큰 효율 사용 가이드', category: 'IT·보안', department: 'IT지원', publishedAt: '2026-06-03', version: '1.0', status: 'CURRENT', supersedesId: null, text: 'AI 개발 도구의 토큰을 효율적으로 사용하려면 질문 범위를 명확히 하고 필요한 코드와 오류 문맥만 제공합니다. 민감정보는 입력하지 않습니다.' },
  { documentId: 'MANUAL-AI-TOOL-2026-1.0', versionGroupId: 'AI-TOOL', title: '사내 AI 업무 도구 사용 안내', category: 'IT·보안', department: 'IT지원', publishedAt: '2026-06-02', version: '1.0', status: 'CURRENT', supersedesId: null, text: '사내 AI 업무 도구를 사용할 때 승인된 계정을 사용하고 회사 보안 지침을 준수합니다. 결과는 담당자가 다시 검토합니다.' },
  { documentId: 'MANUAL-OUTLOOK-2026-1.0', versionGroupId: 'OUTLOOK', title: '그룹웨어 회사 메일 Outlook 연결 방법', category: '업무 가이드', department: 'IT지원', publishedAt: '2026-06-10', version: '1.0', status: 'CURRENT', supersedesId: null, text: '다우오피스 그룹웨어 회사 메일을 Outlook에 연결하려면 계정 설정에서 회사 이메일 주소와 지정된 메일 서버 정보를 입력합니다.' },
  { documentId: 'INFRA-NAS-2026-1.0', versionGroupId: 'NAS', title: '사내 NAS 파일 저장소 이용 안내', category: '장비·인프라', department: 'IT지원', publishedAt: '2026-06-11', version: '1.0', status: 'CURRENT', supersedesId: null, text: '사내 NAS 파일 서버는 부서 공용 저장소입니다. 권한이 필요한 폴더는 IT지원 담당자에게 접근 권한을 요청합니다.' },
  { documentId: 'RULE-WORKWEEK-2026-1.0', versionGroupId: 'WORKWEEK', title: '주 4.5일제 운영정책 변경 안내', category: '인사·노무', department: '인사운영', publishedAt: '2026-07-27', version: '1.0', status: 'CURRENT', supersedesId: null, text: '주4.5일제 근무제도 변경 내용과 금요일 근무시간, 연차 사용 기준을 안내합니다. 변경된 운영정책의 적용일을 확인합니다.' }
];

const records: WikiDocumentRecord[] = seeds.map((seed, index) => ({
  ...seed,
  audiences: ['WORK-OVERTIME-2026-2.0', 'HR-LEGAL-TRAINING-2026-2.0', 'MANUAL-CALENDAR-2026-1.0'].includes(seed.documentId) ? ['NEW_HIRE'] : [],
  onboardingPriority: ['WORK-OVERTIME-2026-2.0', 'MANUAL-CALENDAR-2026-1.0'].includes(seed.documentId) ? 1 : seed.documentId === 'HR-LEGAL-TRAINING-2026-2.0' ? 2 : undefined,
  sourcePostId: String(index + 1),
  author: '담당자',
  year: Number(seed.publishedAt.slice(0, 4)),
  effectiveAt: seed.publishedAt,
  keywords: seed.title.split(/\s+/),
  summary: seed.text.slice(0, 100),
  extractedText: seed.text,
  changeNote: seed.status === 'CURRENT' ? '최신 공지' : '후속 공지로 대체됨',
  independent: !seed.supersedesId,
  sourceHtmlPath: `${index + 1}_${seed.publishedAt}_담당자_공지.html`,
  fileSizeBytes: 1024,
  sha256: String(index).padStart(64, '0'),
  attachments: [],
  sourceProvenance: '테스트용 비식별 게시판 구조'
}));

const contents: Record<string, WikiDocumentContent> = Object.fromEntries(seeds.map((seed) => [seed.documentId, {
  sections: [{ title: '주요 내용', blocks: [{ type: 'paragraph', text: seed.text }] }]
}]));

const groupIds = [...new Set(records.map((record) => record.versionGroupId))];
const versionGroups = groupIds.map((versionGroupId) => {
  const versions = records.filter((record) => record.versionGroupId === versionGroupId);
  return { versionGroupId, title: versions.at(-1)!.title, versions: versions.map((record) => record.documentId), currentId: versions.at(-1)!.documentId };
});

export const wikiFixtureIndex: WikiDatasetIndex = {
  dataset: {
    name: '테스트 위키', description: '외부 게시판 수집 구조 테스트', generatedAt: '2026-08-10T00:00:00Z',
    years: [2024, 2025, 2026], documentCount: records.length,
    documentsPerYear: Object.fromEntries([2024, 2025, 2026].map((year) => [String(year), records.filter((record) => record.year === year).length])), sourceKind: 'external-company-board-export'
  },
  categories: [...new Set(records.map((record) => record.category))],
  versionGroups,
  documents: records
};

export const wikiFixtureContents = contents;

export const wikiFixtureSearchIndex: WikiSearchIndex = {
  generatedAt: '2026-08-10T00:00:00Z',
  documentCount: records.length,
  chunkCount: records.length,
  chunks: records.map((record, index) => ({
    chunkId: `${record.documentId}-CHUNK-001`, documentId: record.documentId, versionGroupId: record.versionGroupId,
    title: record.title, category: record.category, version: record.version, status: record.status,
    audiences: record.audiences, onboardingPriority: record.onboardingPriority,
    department: record.department, year: record.year, publishedAt: record.publishedAt, effectiveAt: record.effectiveAt,
    keywords: record.keywords, chunkIndex: 0, content: seeds[index].text
  }))
};
