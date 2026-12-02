export type SummarySectionCode = 'SUMMARY' | 'COMPLETED' | 'IN_PROGRESS' | 'ISSUE' | 'AUTOMATION' | 'NOTE';
export type ReviewStatus = 'DETECTED' | 'REVIEWING' | 'APPROVED' | 'REJECTED' | 'REQUESTED';

export interface Employee {
  id: string;
  name: string;
  departmentId: string;
  departmentName: string;
  position: string;
}

export interface DailyWorkSummary {
  id: string;
  employeeId: string;
  workDate: string;
  workdayStatus: 'WORKING' | 'LEAVE' | 'HOLIDAY';
  overallSummaryText: string;
  analysisCompletedAt: string;
  createdAt: string;
  updatedAt: string;
  isNew?: boolean;
}

export interface DailySummaryItem {
  id: string;
  summaryId: string;
  sectionCode: SummarySectionCode;
  itemTypeCode: string;
  title: string;
  detailText?: string;
  durationMin?: number;
  relatedEntityId?: string;
}

export interface ActivitySegment {
  id: string;
  employeeId: string;
  startedAt: string;
  endedAt: string;
  durationMin: number;
  activityCategoryCode: string;
  label: string;
  description: string;
}

export interface IssueEvent {
  id: string;
  employeeId: string;
  issueTypeCode: string;
  title: string;
  detailText?: string;
  durationMin?: number;
  occurredAt: string;
  severity: 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';
  status: 'OPEN' | 'CHECKING' | 'RESOLVED';
}

export interface AutomationCandidate {
  id: string;
  employeeId?: string;
  departmentId?: string;
  departmentName: string;
  title: string;
  priorityScore: number;
  suitabilityScore: number;
  repeatFrequency: string;
  monthlyMinutes: number;
  estimatedSavingMinutes?: number;
  recommendationReason: string;
  reviewStatus: ReviewStatus;
}
