import type { WorkActivity } from '../types/workspace';

export interface ActivityFilters {
  dateFrom?: string;
  dateTo?: string;
  project?: string;
  program?: string;
  type?: string;
}

export const activityDate = (activity: WorkActivity) => activity.occurredAt.slice(0, 10);

export function filterActivities(activities: WorkActivity[], filters: ActivityFilters) {
  return activities.filter((activity) => {
    const date = activityDate(activity);
    return (!filters.dateFrom || date >= filters.dateFrom) && (!filters.dateTo || date <= filters.dateTo) &&
      (!filters.project || filters.project === '전체 프로젝트' || activity.project === filters.project) &&
      (!filters.program || filters.program === '전체 프로그램' || activity.program === filters.program) &&
      (!filters.type || filters.type === '전체 유형' || activity.type === filters.type);
  });
}

export function groupMinutes(activities: WorkActivity[], key: 'program' | 'project' | 'type') {
  const grouped = new Map<string, number>();
  activities.forEach((activity) => grouped.set(activity[key], (grouped.get(activity[key]) || 0) + activity.durationMinutes));
  return [...grouped.entries()].map(([label, minutes]) => ({ label, minutes })).sort((a, b) => b.minutes - a.minutes);
}

export function dailyMinutes(activities: WorkActivity[]) {
  const grouped = new Map<string, number>();
  activities.forEach((activity) => { const date = activityDate(activity); grouped.set(date, (grouped.get(date) || 0) + activity.durationMinutes); });
  return [...grouped.entries()].map(([date, minutes]) => ({ date, minutes })).sort((a, b) => a.date.localeCompare(b.date));
}

export function activitySummary(activities: WorkActivity[]) {
  const totalMinutes = activities.reduce((sum, item) => sum + item.durationMinutes, 0);
  const focusedMinutes = activities.filter((item) => ['코드 작성', '코드 수정', '오류 분석', '모델 학습', '코드 리뷰'].includes(item.type)).reduce((sum, item) => sum + item.durationMinutes, 0);
  const completed = activities.filter((item) => item.status === '완료').length;
  const issueCount = new Set(activities.flatMap((item) => item.issueId ? [item.issueId] : [])).size;
  const repeatCount = activities.filter((item) => item.repeatCount >= 3).length;
  const automationCount = new Set(activities.flatMap((item) => item.automationCandidateId ? [item.automationCandidateId] : [])).size;
  return { totalMinutes, focusedMinutes, completed, issueCount, repeatCount, automationCount };
}

export const formatMinutes = (minutes: number) => `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`;
