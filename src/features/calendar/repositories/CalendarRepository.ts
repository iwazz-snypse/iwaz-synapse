import type { ScheduleCandidate } from '../../../types/workSummary';
import type {
  CalendarEvent,
  CalendarRange,
  CandidateRepository,
  CreateCalendarEventInput,
  UpdateCalendarEventInput
} from '../types';

export interface CalendarRepository {
  getEvents(range: CalendarRange): Promise<CalendarEvent[]>;
  createEvent(input: CreateCalendarEventInput): Promise<CalendarEvent>;
  updateEvent(id: string, input: UpdateCalendarEventInput): Promise<CalendarEvent>;
  cancelEvent(id: string): Promise<CalendarEvent>;
  deleteEvent(id: string): Promise<void>;
}

export interface ScheduleRepository extends CalendarRepository, CandidateRepository {
  getCandidates(): Promise<ScheduleCandidate[]>;
}

