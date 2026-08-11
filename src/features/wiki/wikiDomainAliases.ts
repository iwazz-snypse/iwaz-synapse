import { compactWikiQueryText, normalizeWikiQueryText } from './wikiQueryNormalizer.js';

export interface WikiDomainAliasGroup {
  concept: string;
  aliases: readonly string[];
}

export const wikiDomainAliasGroups: readonly WikiDomainAliasGroup[] = [
  { concept: '주4.5일제', aliases: ['4.5일제', '주 4.5일제', '주4.5일제', '주 4일 반', '주4일반', '금요일 쉬는 제도', '금요일 연차', '4.5일 근무'] },
  { concept: '다우오피스', aliases: ['다우', '다우오피스', '그룹웨어', '사내 시스템'] },
  { concept: '연차', aliases: ['연차', '휴가', '연차신청', '연차 신청', '휴가신청', '휴가 신청'] },
  { concept: '반차', aliases: ['반차', '오전 반차', '오후 반차', '반일 휴가'] },
  { concept: '연장근무', aliases: ['연장근무', '초과근로', '초과근무', '연장 근로', '야근'] },
  { concept: '근태', aliases: ['근태', '근무시간', '출퇴근', '근태관리', '출근', '퇴근'] },
  { concept: 'nas', aliases: ['nas', '나스', '사내 저장소', '파일 서버', '공용 저장소'] },
  { concept: '법인카드', aliases: ['법카', '법인카드', '회사 카드'] },
  { concept: 'outlook', aliases: ['outlook', '아웃룩', '회사메일', '회사 메일', '사내 메일'] },
  { concept: 'vscode', aliases: ['vs code', 'vscode', '브이에스코드', '코드 편집기'] },
  { concept: 'ai', aliases: ['ai', '인공지능', '생성형 ai', 'ai 도구'] },
  { concept: 'dlp', aliases: ['dlp', '정보유출방지', '정보 유출 방지', '보안 프로그램'] },
  { concept: '법정의무교육', aliases: ['법정교육', '법정 의무 교육', '법정의무교육', '필수 교육'] },
  { concept: '신규입사', aliases: ['신입', '신입사원', '신규 입사', '처음 입사', '첫 출근', '온보딩'] }
];

export interface WikiAliasExpansion {
  concepts: string[];
  aliases: string[];
}

export function expandWikiDomainAliases(query: string): WikiAliasExpansion {
  const normalizedQuery = normalizeWikiQueryText(query);
  const compactQuery = compactWikiQueryText(query);
  const matchedGroups = wikiDomainAliasGroups.filter((group) => group.aliases.some((alias) => {
    const normalizedAlias = normalizeWikiQueryText(alias);
    const compactAlias = compactWikiQueryText(alias);
    return normalizedAlias.length >= 2 && (normalizedQuery.includes(normalizedAlias) || compactQuery.includes(compactAlias));
  }));
  return {
    concepts: [...new Set(matchedGroups.map((group) => normalizeWikiQueryText(group.concept)))],
    aliases: [...new Set(matchedGroups.flatMap((group) => group.aliases.map(normalizeWikiQueryText)))]
  };
}
