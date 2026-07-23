export type Severity = 'normal' | 'warning' | 'danger' | 'info';
export type DemoState = 'normal' | 'loading' | 'empty' | 'error' | 'forbidden';

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  href: string;
  severity: Severity;
}

export interface ServerItem {
  id: number;
  name: string;
  purpose: string;
  department: string;
  owner: string;
  status: Severity;
  cpu: number;
  memory: number;
  disk: number;
  network: string;
  checkedAt: string;
  sslExpiry: string;
  maintenance: string;
}

export interface WikiDocument {
  id: number;
  title: string;
  category: string;
  summary: string;
  tags: string[];
  department: string;
  visibility: string;
  version: string;
  revisedAt: string;
  body: string;
}

export interface ScheduleItem {
  id: number;
  title: string;
  date: string;
  time: string;
  department: string;
  type: string;
  attendees: string[];
  description: string;
  status: '확정' | '승인 대기' | '거절';
}

export interface DeveloperPost {
  id: number;
  title: string;
  errorType: string;
  stack: string[];
  project: string;
  message: string;
  cause: string;
  solution: string;
  code: string;
  author: string;
  date: string;
  review: string;
  tags: string[];
  visibility: string;
  resolved: boolean;
  favorite: boolean;
}
