import type { ScheduleCandidate } from '../../types/workSummary';

export type CalendarEventType =
  | 'MEETING'
  | 'PROJECT'
  | 'DEADLINE'
  | 'ADMIN'
  | 'INFRASTRUCTURE'
  | 'LEAVE'
  | 'AUTOMATION'
  | 'ETC';

export type CalendarEventSource =
  | 'MANUAL'
  | 'DAILY_WORK_SUMMARY'
  | 'MEETING_MINUTES'
  | 'INFRASTRUCTURE_LOG'
  | 'SYSTEM';

export type CalendarEventStatus = 'DRAFT' | 'PENDING_REVIEW' | 'CONFIRMED' | 'CANCELLED';
export type CalendarVisibility = 'PRIVATE' | 'DEPARTMENT' | 'COMPANY';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  eventType: CalendarEventType;
  source: CalendarEventSource;
  status: CalendarEventStatus;
  visibility: CalendarVisibility;
  departmentId?: string;
  departmentName?: string;
  organizerId?: string;
  organizerName?: string;
  participantIds?: string[];
  participantNames?: string[];
  location?: string;
  sourceCandidateId?: string;
  sourceSummaryId?: string;
  createdAt: string;
  updatedAt: string;
}

export type CreateCalendarEventInput = Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateCalendarEventInput = Partial<CreateCalendarEventInput>;

export interface CalendarRange {
  start: string;
  end: string;
}

export interface CalendarFilters {
  query: string;
  departmentId: string;
  eventType: CalendarEventType | 'ALL';
  visibility: CalendarVisibility | 'ALL';
  status: CalendarEventStatus | 'ALL';
  source: CalendarEventSource | 'ALL';
  mineOnly: boolean;
  aiOnly: boolean;
}

export interface CalendarEventFormValue {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  eventType: CalendarEventType;
  visibility: CalendarVisibility;
  departmentId: string;
  departmentName: string;
  participantNames: string;
  location: string;
}

export interface CandidateRepository {
  getCandidates(): Promise<ScheduleCandidate[]>;
  saveCandidates(candidates: ScheduleCandidate[]): Promise<void>;
}

