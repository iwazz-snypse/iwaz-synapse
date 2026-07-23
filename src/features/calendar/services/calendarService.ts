import type { ScheduleCandidate } from '../../../types/workSummary';
import { initialCalendarEvents } from '../calendar.mock';
import { overlaps } from '../dateUtils';
import type { ScheduleRepository } from '../repositories/CalendarRepository';
import { createCalendarRepository } from '../repositories/createCalendarRepository';
import type { CalendarEvent, CalendarRange, CreateCalendarEventInput, UpdateCalendarEventInput } from '../types';
import { MockCalendarNotificationService } from './notificationService';

const normalizeTitle = (value: string) => value.replace(/\s/g, '').toLocaleLowerCase('ko-KR');

export class CalendarService {
  constructor(
    private repository: ScheduleRepository,
    private notificationService = new MockCalendarNotificationService()
  ) {}

  getEvents(range: CalendarRange) {
    return this.repository.getEvents(range);
  }

  getCandidates() {
    return this.repository.getCandidates();
  }

  async findDuplicates(input: CreateCalendarEventInput, excludeId?: string) {
    const all = await this.repository.getEvents({ start: '2000-01-01', end: '2100-12-31' });
    const candidate: CalendarEvent = {
      ...input,
      id: 'duplicate-check',
      createdAt: '',
      updatedAt: ''
    };
    return all.filter((event) => {
      if (event.id === excludeId || event.status === 'CANCELLED') return false;
      const sameTitle = normalizeTitle(event.title) === normalizeTitle(candidate.title);
      const sameDepartment = !!event.departmentId && event.departmentId === candidate.departmentId;
      const sameOrganizer = !!event.organizerId && event.organizerId === candidate.organizerId;
      const sharedParticipant = event.participantNames?.some((name) => candidate.participantNames?.includes(name));
      return overlaps(event, candidate) && (sameTitle || sameDepartment || sameOrganizer || !!sharedParticipant);
    });
  }

  async createEvent(input: CreateCalendarEventInput, duplicateAccepted = false) {
    const created = await this.repository.createEvent(input);
    this.notificationService.record(
      duplicateAccepted ? 'DUPLICATE_ACCEPTED' : 'CALENDAR_CREATED',
      `${created.title} 일정이 등록되었습니다.`
    );
    return created;
  }

  async updateEvent(id: string, input: UpdateCalendarEventInput, duplicateAccepted = false) {
    const updated = await this.repository.updateEvent(id, input);
    this.notificationService.record(
      duplicateAccepted ? 'DUPLICATE_ACCEPTED' : 'CALENDAR_UPDATED',
      `${updated.title} 일정이 수정되었습니다.`
    );
    return updated;
  }

  async cancelEvent(id: string) {
    const cancelled = await this.repository.cancelEvent(id);
    this.notificationService.record('CALENDAR_CANCELLED', `${cancelled.title} 일정이 취소되었습니다.`);
    return cancelled;
  }

  async deleteEvent(id: string, title: string) {
    await this.repository.deleteEvent(id);
    this.notificationService.record('CALENDAR_DELETED', `${title} 일정이 삭제되었습니다.`);
  }

  async approveCandidate(candidate: ScheduleCandidate, input: CreateCalendarEventInput, duplicateAccepted = false) {
    const allEvents = await this.repository.getEvents({ start: '2000-01-01', end: '2100-12-31' });
    const existing = allEvents.find((event) => event.sourceCandidateId === candidate.id);
    if (existing) throw new Error('이미 캘린더에 등록된 일정 후보입니다.');
    const event = await this.repository.createEvent({ ...input, sourceCandidateId: candidate.id });
    const candidates = await this.repository.getCandidates();
    await this.repository.saveCandidates(candidates.map((item) =>
      item.id === candidate.id ? { ...item, reviewStatus: 'APPROVED' } : item
    ));
    this.notificationService.record(
      duplicateAccepted ? 'DUPLICATE_ACCEPTED' : 'CANDIDATE_APPROVED',
      `${candidate.title} 후보가 승인되었습니다.`
    );
    return event;
  }

  async rejectCandidate(id: string) {
    const candidates = await this.repository.getCandidates();
    const rejected = candidates.find((item) => item.id === id);
    await this.repository.saveCandidates(candidates.map((item) =>
      item.id === id ? { ...item, reviewStatus: 'REJECTED' } : item
    ));
    this.notificationService.record('CANDIDATE_REJECTED', `${rejected?.title ?? id} 후보가 거절되었습니다.`);
  }
}

export const calendarService = new CalendarService(createCalendarRepository());

export const resetCalendarMockForTests = () => initialCalendarEvents;
