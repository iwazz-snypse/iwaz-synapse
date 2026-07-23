import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { formatDateKey, formatMonthTitle, getMonthGrid, occursOnDate } from '../features/calendar/dateUtils';
import { LocalStorageCalendarRepository, calendarStorageKeys } from '../features/calendar/repositories/LocalStorageCalendarRepository';
import { CalendarService } from '../features/calendar/services/calendarService';
import type { CreateCalendarEventInput } from '../features/calendar/types';

const uniqueEvent: CreateCalendarEventInput = {
  title: '[테스트] 신규 일정',
  description: '브라우저 저장소 영속화 확인',
  startAt: '2026-07-15T09:00:00+09:00',
  endAt: '2026-07-15T10:00:00+09:00',
  allDay: false,
  eventType: 'MEETING',
  source: 'MANUAL',
  status: 'CONFIRMED',
  visibility: 'DEPARTMENT',
  departmentId: 'DEPT-DEV',
  departmentName: '가상 제품개발팀',
  organizerId: 'EMP-SAMPLE-001',
  organizerName: '김가상',
  participantNames: ['김가상']
};

describe('월간 일정 관리', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('월요일 시작 6주 달력과 다일 일정을 계산한다', () => {
    const days = getMonthGrid(new Date(2026, 6, 1));
    expect(days).toHaveLength(42);
    expect(days[0].getDay()).toBe(1);
    const multiDay = {
      ...uniqueEvent,
      id: 'multi',
      startAt: '2026-07-20',
      endAt: '2026-07-24',
      allDay: true,
      createdAt: '',
      updatedAt: ''
    };
    expect(occursOnDate(multiDay, '2026-07-22')).toBe(true);
    expect(occursOnDate(multiDay, '2026-07-25')).toBe(false);
  });

  it('저장소를 다시 생성해도 등록한 일정이 유지된다', async () => {
    const firstRepository = new LocalStorageCalendarRepository();
    await firstRepository.createEvent(uniqueEvent);
    const secondRepository = new LocalStorageCalendarRepository();
    const events = await secondRepository.getEvents({ start: '2026-07-01', end: '2026-07-31' });
    expect(events.some((event) => event.title === uniqueEvent.title)).toBe(true);
    expect(localStorage.getItem(calendarStorageKeys.events)).toContain(uniqueEvent.title);
  });

  it('승인한 일정 후보는 다시 승인할 수 없다', async () => {
    const service = new CalendarService(new LocalStorageCalendarRepository());
    const candidate = (await service.getCandidates())[0];
    const source = candidate.source === 'MANUAL_INPUT' ? 'MANUAL' : candidate.source;
    await service.approveCandidate(candidate, { ...uniqueEvent, source });
    await expect(service.approveCandidate(candidate, { ...uniqueEvent, title: '중복 승인', source })).rejects.toThrow('이미 캘린더에 등록된 일정 후보입니다.');
  });

  it('이전 달과 다음 달을 이동한다', async () => {
    const user = userEvent.setup();
    const now = new Date();
    render(<MemoryRouter initialEntries={['/schedule']}><App /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: formatMonthTitle(now) })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '이전 달' }));
    expect(screen.getByRole('heading', { name: formatMonthTitle(new Date(now.getFullYear(), now.getMonth() - 1, 1)) })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다음 달' }));
    expect(screen.getByRole('heading', { name: formatMonthTitle(now) })).toBeInTheDocument();
  });

  it('날짜 셀에서 일정 등록 후 즉시 저장한다', async () => {
    const user = userEvent.setup();
    const now = new Date();
    const selectedDate = formatDateKey(new Date(now.getFullYear(), now.getMonth(), 15));
    render(<MemoryRouter initialEntries={['/schedule']}><App /></MemoryRouter>);
    await user.click(await screen.findByRole('button', { name: `${selectedDate} 일정 등록` }));
    const dialog = screen.getByRole('dialog', { name: '새 일정 등록' });
    expect(within(dialog).getByLabelText('시작 날짜 *')).toHaveValue(selectedDate);
    await user.type(within(dialog).getByLabelText('일정 제목 *'), '테스트 화면 등록 일정');
    await user.click(within(dialog).getByRole('button', { name: '일정 등록' }));
    await waitFor(() => expect(screen.getByText('새 일정을 등록했습니다.')).toBeInTheDocument());
    expect(localStorage.getItem(calendarStorageKeys.events)).toContain('테스트 화면 등록 일정');
  });
});
