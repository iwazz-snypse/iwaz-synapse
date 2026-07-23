import type { ScheduleRepository } from './CalendarRepository';
import { LocalStorageCalendarRepository } from './LocalStorageCalendarRepository';

export const createCalendarRepository = (): ScheduleRepository => {
  const environment = (import.meta as ImportMeta & { env?: Record<string, string> }).env;
  const useMock = environment?.VITE_USE_MOCK_API !== 'false';
  if (!useMock) {
    // TODO(2차): ApiCalendarRepository를 생성하도록 교체한다.
    throw new Error('ApiCalendarRepository는 2차 Spring Boot 연동에서 제공됩니다.');
  }
  return new LocalStorageCalendarRepository();
};
