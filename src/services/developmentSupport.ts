import type { DeveloperPost, DevelopmentSupportCategoryCode } from '../types';

export const currentDeveloperUserId = 'current-user';

export const categoryLabelMap: Record<DevelopmentSupportCategoryCode, string> = {
  FRONTEND: '프론트엔드', BACKEND: '백엔드', DATABASE: '데이터베이스', INFRA_DEPLOY: '인프라·배포',
  VERSION_CONTROL: '형상관리', AUTH_SECURITY: '인증·보안', ETC: '기타'
};

export const categoryOptions = [
  { value: 'ALL', label: '전체' },
  ...Object.entries(categoryLabelMap).map(([value, label]) => ({ value, label }))
] as Array<{ value: DevelopmentSupportCategoryCode | 'ALL'; label: string }>;

const categoryAliases: Record<string, DevelopmentSupportCategoryCode> = {
  FRONTEND: 'FRONTEND', FRONT_END: 'FRONTEND', FE: 'FRONTEND', 프론트엔드: 'FRONTEND',
  BACKEND: 'BACKEND', BACK_END: 'BACKEND', BE: 'BACKEND', 서버: 'BACKEND', 백엔드: 'BACKEND',
  DATABASE: 'DATABASE', DB: 'DATABASE', MARIADB: 'DATABASE', JPA: 'DATABASE', 데이터베이스: 'DATABASE',
  INFRA_DEPLOY: 'INFRA_DEPLOY', INFRA: 'INFRA_DEPLOY', DEPLOY: 'INFRA_DEPLOY', 인프라_배포: 'INFRA_DEPLOY', 인프라배포: 'INFRA_DEPLOY',
  VERSION_CONTROL: 'VERSION_CONTROL', GIT: 'VERSION_CONTROL', 형상_관리: 'VERSION_CONTROL', 형상관리: 'VERSION_CONTROL',
  AUTH_SECURITY: 'AUTH_SECURITY', AUTH: 'AUTH_SECURITY', SECURITY: 'AUTH_SECURITY', 인증_보안: 'AUTH_SECURITY', 인증보안: 'AUTH_SECURITY',
  ETC: 'ETC', 기타: 'ETC'
};

export function normalizeCategory(value: string | null | undefined): DevelopmentSupportCategoryCode | 'ALL' {
  if (!value || value.toUpperCase() === 'ALL' || value === '전체') return 'ALL';
  const key = value.trim().replace(/[\s·-]+/g, '_').toUpperCase();
  return categoryAliases[key] || categoryAliases[key.replaceAll('_', '')] || 'ALL';
}

export const getCategoryLabel = (category: DevelopmentSupportCategoryCode) => categoryLabelMap[category] || categoryLabelMap.ETC;
export const getAllPosts = (posts: DeveloperPost[]) => posts;
export const getResolvedPosts = (posts: DeveloperPost[]) => posts.filter((post) => post.status === '해결 완료' && post.cause.trim() && post.solution.trim());
export const getFrequentPosts = (posts: DeveloperPost[], minimumOccurrences = 4) => posts.filter((post) => post.occurrenceCount >= minimumOccurrences);
export const getMyPosts = (posts: DeveloperPost[], authorId = currentDeveloperUserId) => posts.filter((post) => post.authorId === authorId);
export const getPostsByCategory = (posts: DeveloperPost[], category: DevelopmentSupportCategoryCode | 'ALL') => category === 'ALL' ? posts : posts.filter((post) => post.category === category);

export interface DevelopmentSupportFilters {
  category?: DevelopmentSupportCategoryCode | 'ALL';
  status?: DeveloperPost['status'] | 'ALL';
  severity?: DeveloperPost['severity'] | 'ALL';
  query?: string;
}

export function filterDevelopmentSupportPosts(posts: DeveloperPost[], filters: DevelopmentSupportFilters) {
  const query = filters.query?.trim().toLowerCase() || '';
  return getPostsByCategory(posts, filters.category || 'ALL').filter((post) =>
    (!filters.status || filters.status === 'ALL' || post.status === filters.status) &&
    (!filters.severity || filters.severity === 'ALL' || post.severity === filters.severity) &&
    (!query || `${post.title} ${post.message} ${post.stack.join(' ')} ${post.tags.join(' ')}`.toLowerCase().includes(query))
  );
}

export function getDevelopmentSupportStats(posts: DeveloperPost[]) {
  return {
    total: posts.length,
    resolving: posts.filter((post) => post.status === '해결 중').length,
    resolved: getResolvedPosts(posts).length,
    frequent: getFrequentPosts(posts).length,
    mine: getMyPosts(posts).length,
    byCategory: Object.fromEntries(Object.keys(categoryLabelMap).map((category) => [category, posts.filter((post) => post.category === category).length])) as Record<DevelopmentSupportCategoryCode, number>
  };
}
