export type CalendarNotificationType =
  | 'CALENDAR_CREATED'
  | 'CALENDAR_UPDATED'
  | 'CALENDAR_CANCELLED'
  | 'CALENDAR_DELETED'
  | 'CANDIDATE_APPROVED'
  | 'CANDIDATE_REJECTED'
  | 'DUPLICATE_ACCEPTED';

interface CalendarNotificationRecord {
  id: string;
  type: CalendarNotificationType;
  message: string;
  createdAt: string;
}

const NOTIFICATION_KEY = 'iwaz-synapse-calendar-notifications-v1';

export class MockCalendarNotificationService {
  record(type: CalendarNotificationType, message: string) {
    const saved = localStorage.getItem(NOTIFICATION_KEY);
    const current = saved ? JSON.parse(saved) as CalendarNotificationRecord[] : [];
    const next: CalendarNotificationRecord = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type,
      message,
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify([next, ...current].slice(0, 50)));
  }
}

