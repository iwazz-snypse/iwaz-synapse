import type { CalendarEvent } from './types';

export const CALENDAR_WEEK_START = 1;
export const SEOUL_OFFSET = '+09:00';

export const formatDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const parseDateKey = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const addDays = (date: Date, days: number) => {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
};

export const addMonths = (date: Date, months: number) =>
  new Date(date.getFullYear(), date.getMonth() + months, 1);

export const getMonthGrid = (anchor: Date) => {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = (first.getDay() - CALENDAR_WEEK_START + 7) % 7;
  const gridStart = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
};

export const getGridRange = (anchor: Date) => {
  const days = getMonthGrid(anchor);
  return { start: formatDateKey(days[0]), end: formatDateKey(days[days.length - 1]) };
};

export const toEventDateKey = (value: string) => value.slice(0, 10);
export const toSeoulDateTime = (date: string, time: string) => `${date}T${time}:00${SEOUL_OFFSET}`;

export const occursOnDate = (event: CalendarEvent, dateKey: string) =>
  toEventDateKey(event.startAt) <= dateKey && toEventDateKey(event.endAt) >= dateKey;

export const overlaps = (left: CalendarEvent, right: CalendarEvent) =>
  left.startAt <= right.endAt && left.endAt >= right.startAt;

export const isAiSource = (event: Pick<CalendarEvent, 'source'>) =>
  event.source === 'DAILY_WORK_SUMMARY' || event.source === 'MEETING_MINUTES' || event.source === 'INFRASTRUCTURE_LOG';

export const formatMonthTitle = (date: Date) =>
  new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', timeZone: 'Asia/Seoul' }).format(date);

export const formatEventDateTime = (event: CalendarEvent) => {
  const start = toEventDateKey(event.startAt);
  const end = toEventDateKey(event.endAt);
  if (event.allDay) return start === end ? `${start} · 종일` : `${start} ~ ${end} · 종일`;
  const startTime = event.startAt.slice(11, 16);
  const endTime = event.endAt.slice(11, 16);
  return start === end ? `${start} ${startTime}–${endTime}` : `${start} ${startTime} ~ ${end} ${endTime}`;
};

