import type { DeveloperPost } from '../types';
import type { AutomationCandidateRecord, AutomationRequestRecord, WorkActivity, WorkIssue } from '../types/workspace';

export function getCandidateActivities(candidate: AutomationCandidateRecord, activities: WorkActivity[]) {
  const activityById = new Map(activities.map((activity) => [activity.id, activity]));
  return candidate.activityIds.flatMap((activityId) => {
    const activity = activityById.get(activityId);
    return activity ? [activity] : [];
  });
}

export function getRequestCandidate(request: AutomationRequestRecord, candidates: AutomationCandidateRecord[]) {
  return request.candidateId ? candidates.find((candidate) => candidate.id === request.candidateId) : undefined;
}

export function getIssueDeveloperPost(issue: WorkIssue, posts: DeveloperPost[]) {
  return issue.relatedDeveloperPostId ? posts.find((post) => post.id === issue.relatedDeveloperPostId) : undefined;
}

export function getWorkspaceConnectionErrors(
  activities: WorkActivity[],
  issues: WorkIssue[],
  candidates: AutomationCandidateRecord[],
  requests: AutomationRequestRecord[],
  posts: DeveloperPost[]
) {
  const errors: string[] = [];
  const activityIds = new Set(activities.map((activity) => activity.id));
  const candidateIds = new Set(candidates.map((candidate) => candidate.id));

  candidates.forEach((candidate) => {
    candidate.activityIds.filter((id) => !activityIds.has(id)).forEach((id) => errors.push(`${candidate.id} 후보의 업무 활동 ${id}를 찾을 수 없습니다.`));
  });
  requests.forEach((request) => {
    const candidate = getRequestCandidate(request, candidates);
    if (request.candidateId && !candidate) errors.push(`${request.id} 요청의 자동화 후보 ${request.candidateId}를 찾을 수 없습니다.`);
    if (candidate && candidate.estimatedSavingMinutes !== request.estimatedSavingMinutes) errors.push(`${request.id} 요청의 예상 절감 시간이 후보와 다릅니다.`);
    const latestStatus = [...request.history].reverse().find((entry) => entry.type === '상태 변경')?.to;
    if (latestStatus && latestStatus !== request.status) errors.push(`${request.id} 요청의 현재 상태와 최근 이력이 다릅니다.`);
    if (request.status !== '적용 완료' && request.executions.length) errors.push(`${request.id} 요청은 적용 완료 전 실행 결과를 가질 수 없습니다.`);
  });
  issues.forEach((issue) => {
    if (issue.relatedDeveloperPostId && !getIssueDeveloperPost(issue, posts)) errors.push(`${issue.id} 이슈의 개발 지원 글을 찾을 수 없습니다.`);
  });
  return errors;
}
