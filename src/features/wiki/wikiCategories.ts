export const WIKI_CATEGORIES = ['전사 공지', '인사·복지', '규정·경영지원', 'IT·인프라', '업무 가이드'] as const;

const legacyCategoryMap: Record<string, typeof WIKI_CATEGORIES[number]> = {
  '전사 공지': '전사 공지',
  '공지': '전사 공지',
  '인사·노무': '인사·복지',
  '인사': '인사·복지',
  '인사운영': '인사·복지',
  '복지·행사': '인사·복지',
  '복지': '인사·복지',
  '조직문화': '인사·복지',
  '규정·제도': '규정·경영지원',
  '경영·협의': '규정·경영지원',
  '경영지원': '규정·경영지원',
  '경영기획': '규정·경영지원',
  'IT·보안': 'IT·인프라',
  '장비·인프라': 'IT·인프라',
  'IT지원': 'IT·인프라',
  '전산': 'IT·인프라',
  '업무 가이드': '업무 가이드'
};

interface WikiCategoryContext {
  title?: string;
  department?: string;
  keywords?: string[];
  text?: string;
  attachmentNames?: string[];
}

const categoryRules: Array<[typeof WIKI_CATEGORIES[number], string[]]> = [
  ['IT·인프라', ['서버', '네트워크', '보안', '계정', '비밀번호', '장비', '노트북', '모니터', '프린터', 'nas', 'vpn', '소프트웨어', '라이선스', '전산']],
  ['인사·복지', ['인사발령', '채용', '입사', '퇴사', '급여', '연차', '휴가', '근태', '근무', '교육', '복지', '건강검진', '워크숍', '워크샵', '동아리', '행사']],
  ['규정·경영지원', ['규정', '지침', '제도', '노사협의', '경영', '법인카드', '출장', '정산', '증빙', '구매', '계약', '결재', '보존', '폐기', '회의실', '사무용품']],
  ['업무 가이드', ['업무 매뉴얼', '사용 가이드', '작성 매뉴얼', '업무 가이드', '사용 방법', '설정 방법', '처리 절차']]
];

const persistentKeywords = ['정책', '규정', '사규', '지침', '기준', '내규', '합의서', '운영원칙', '준수사항', '신청 절차', '처리 절차', '매뉴얼', 'manual', '가이드', '안내서', '사용 안내', '사용 방법', '설정 방법'];
const oneTimeNoticeKeywords = ['일정', '요청', '공유', '실시', '참여', '행사', '회식', '배송', '휴무', '휴일', '설명회', '설문', '제출', '마감', '통제', '중지', '점검', '변경 안내', '결과 안내'];
const companyWideKeywords = ['전 직원', '전직원', '전체 직원', '전 임직원', '임직원 전체', '전사 대상', '모든 임직원'];
const itPolicyKeywords = ['정보보안', '보안 정책', '보안 지침', 'dlp', '정보유출방지', '서버', 'nas', 'vpn', '네트워크', '계정', '시스템 교체', '프로그램 설치', '소프트웨어 설치', 'pcfilter', 'ai 업무 도구', 'claude code', 'gemini'];

export function normalizeWikiCategory(category: string, context: WikiCategoryContext = {}) {
  const normalized = category.trim().normalize('NFKC').replace(/\s+/g, ' ');
  const title = context.title ?? '';
  const haystack = [title, context.department, context.keywords?.join(' '), context.text, context.attachmentNames?.join(' ')].filter(Boolean).join(' ').toLowerCase();
  const titleAndAttachments = [title, context.attachmentNames?.join(' ')].filter(Boolean).join(' ').toLowerCase();
  const persistent = persistentKeywords.some((keyword) => titleAndAttachments.includes(keyword));
  const titleHasNotice = /\[\s*공지\s*\]/i.test(title);
  const oneTimeNotice = oneTimeNoticeKeywords.some((keyword) => haystack.includes(keyword));
  const companyWide = companyWideKeywords.some((keyword) => haystack.includes(keyword));
  if (titleHasNotice && persistent) {
    if (itPolicyKeywords.some((keyword) => haystack.includes(keyword))) return 'IT·인프라';
    if (['매뉴얼', 'manual', '가이드', '안내서', '사용 안내', '사용 방법', '설정 방법'].some((keyword) => titleAndAttachments.includes(keyword))) return '업무 가이드';
    return '규정·경영지원';
  }
  if (titleHasNotice && (oneTimeNotice || companyWide)) return '전사 공지';
  if (companyWide && oneTimeNotice) return '전사 공지';
  if (persistent) {
    if (itPolicyKeywords.some((keyword) => haystack.includes(keyword))) return 'IT·인프라';
    if (['매뉴얼', 'manual', '가이드', '안내서', '사용 안내', '사용 방법', '설정 방법'].some((keyword) => titleAndAttachments.includes(keyword))) return '업무 가이드';
    return '규정·경영지원';
  }
  const mapped = legacyCategoryMap[normalized];
  if (mapped) return mapped;
  for (const [nextCategory, keywords] of categoryRules) {
    if (keywords.some((keyword) => haystack.includes(keyword))) return nextCategory;
  }
  return '전사 공지';
}
