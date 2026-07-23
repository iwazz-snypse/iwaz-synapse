import { initialCalendarEvents } from '../calendar.mock';
import { toEventDateKey } from '../dateUtils';
import type { CalendarEvent, CalendarRange, CreateCalendarEventInput, UpdateCalendarEventInput } from '../types';
import type { ScheduleCandidate } from '../../../types/workSummary';
import { scheduleCandidates } from '../../../mocks/scheduleCandidates.mock';
import type { ScheduleRepository } from './CalendarRepository';

const EVENT_KEY = 'iwaz-synapse-calendar-events-v1';
const CANDIDATE_KEY = 'iwaz-synapse-calendar-candidates-v1';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const createId = () => globalThis.crypto?.randomUUID?.() ?? `mock-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export class LocalStorageCalendarRepository implements ScheduleRepository {
  private readEvents() {
    try {
      const saved = localStorage.getItem(EVENT_KEY);
      if (saved) return JSON.parse(saved) as CalendarEvent[];
    } catch {
      // 손상된 브라우저 저장값은 안전한 Mock 초기값으로 복구한다.
    }
    const initial = clone(initialCalendarEvents);
    localStorage.setItem(EVENT_KEY, JSON.stringify(initial));
    return initial;
  }

  private writeEvents(events: CalendarEvent[]) {
    localStorage.setItem(EVENT_KEY, JSON.stringify(events));
  }

  async getEvents(range: CalendarRange) {
    return this.readEvents().filter((event) =>
      toEventDateKey(event.startAt) <= range.end && toEventDateKey(event.endAt) >= range.start
    );
  }

  async createEvent(input: CreateCalendarEventInput) {
    const timestamp = new Date().toISOString();
    const event: CalendarEvent = { ...input, id: createId(), createdAt: timestamp, updatedAt: timestamp };
    this.writeEvents([...this.readEvents(), event]);
    return event;
  }

  async updateEvent(id: string, input: UpdateCalendarEventInput) {
    let updated: CalendarEvent | undefined;
    const events = this.readEvents().map((event) => {
      if (event.id !== id) return event;
      updated = { ...event, ...input, id, updatedAt: new Date().toISOString() };
      return updated;
    });
    if (!updated) throw new Error('수정할 일정을 찾을 수 없습니다.');
    this.writeEvents(events);
    return updated;
  }

  async cancelEvent(id: string) {
    return this.updateEvent(id, { status: 'CANCELLED' });
  }

  async deleteEvent(id: string) {
    this.writeEvents(this.readEvents().filter((event) => event.id !== id));
  }

  async getCandidates() {
    try {
      const saved = localStorage.getItem(CANDIDATE_KEY);
      if (saved) return JSON.parse(saved) as ScheduleCandidate[];
    } catch {
      // 손상된 후보 저장값은 초기 Mock 후보로 복구한다.
    }
    const initial = clone(scheduleCandidates);
    localStorage.setItem(CANDIDATE_KEY, JSON.stringify(initial));
    return initial;
  }

  async saveCandidates(candidates: ScheduleCandidate[]) {
    localStorage.setItem(CANDIDATE_KEY, JSON.stringify(candidates));
  }
}

export const calendarStorageKeys = { events: EVENT_KEY, candidates: CANDIDATE_KEY };

