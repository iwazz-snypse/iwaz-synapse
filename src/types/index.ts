export type Severity = 'normal' | 'warning' | 'danger' | 'info';
export type ViewState = 'normal' | 'loading' | 'empty' | 'error' | 'forbidden';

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

export type AssetStatus = 'IN_USE' | 'UNUSED' | 'MAINTENANCE' | 'BROKEN';
export type OperationalStatus = 'RUNNING' | 'IDLE' | 'STOPPED' | 'CHECK_REQUIRED';
export type ResourceStatus = 'AVAILABLE' | 'NORMAL' | 'WARNING' | 'OVERLOADED' | 'UNAVAILABLE';

export interface ServerAsset {
  id: string;
  equipmentName: string;
  model: string;
  manufacturer: string;
  cpuSpec: string;
  ramGb: number | null;
  storage: string;
  gpuModel: string;
  gpuCount: number | null;
  gpuMemoryGb: number | null;
  ipMasked: string;
  macMasked?: string;
  serialMasked?: string;
  assetStatus: AssetStatus;
  operationalStatus: OperationalStatus;
  resourceStatus: ResourceStatus;
  cpuUsage: number | null;
  memoryUsage: number | null;
  gpuUsage: number | null;
  gpuMemoryUsage?: number | null;
  diskUsage?: number | null;
  primaryOwner: string;
  secondaryOwner?: string;
  currentUsers: string[];
  department: string;
  location: string;
  projectIds: string[];
  programIds: string[];
  updatedAt: string;
  note?: string;
}

export interface RuntimeServerAsset extends ServerAsset {
  cpuUsage: number | null;
  memoryUsage: number | null;
  gpuUsage: number | null;
  gpuMemoryUsage: number | null;
  diskUsage: number | null;
}

export interface ProjectAssignment {
  id: string;
  name: string;
  serverIds: string[];
  owner: string;
  department: string;
  period: string;
  purpose: string;
}

export interface RunningProgram {
  id: string;
  name: string;
  version: string;
  serverIds: string[];
  owner: string;
  purpose: string;
  status: 'RUNNING' | 'STOPPED' | 'CHECK_REQUIRED';
}

export type ServerLogLevel = 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';
export interface ServerLogEntry {
  id: string;
  serverId: string;
  serverName: string;
  level: ServerLogLevel;
  occurredAt: string;
  message: string;
  source: string;
}

export type MaintenanceStatus = '예정' | '진행 중' | '완료' | '연기' | '취소';
export interface MaintenanceAlert {
  id: string;
  type: '점검 예정' | '점검 지연' | '점검 완료' | '서버 비가동' | '자원 과부하' | '담당자 확인 필요' | '점검 결과 확인 필요';
  message: string;
  occurredAt: string;
  severity: Severity;
}
export interface MaintenanceEvent {
  id: string;
  title: string;
  serverIds: string[];
  type: '정기 점검' | '장애 점검' | '보안 점검' | '자원 점검';
  owner: string;
  scheduledAt: string;
  durationMinutes: number;
  status: MaintenanceStatus;
  description: string;
  alerts: MaintenanceAlert[];
}

export interface WikiRevision {
  version: string;
  revisedAt: string;
  effectiveAt: string;
  summary: string;
  author: string;
}

export interface WikiDocument {
  id: number;
  title: string;
  category: '공지' | '규정' | '매뉴얼' | '온보딩' | '경영지원' | '보안' | '기타';
  summary: string;
  tags: string[];
  department: string;
  visibility: string;
  version: string;
  revisedAt: string;
  effectiveAt: string;
  status: '게시' | '개정 예정';
  author: string;
  changedSummary: string;
  relatedDocumentIds: number[];
  attachmentNames: string[];
  body: string;
  revisionHistory: WikiRevision[];
}

export interface DeveloperPost {
  id: number;
  category: DevelopmentSupportCategoryCode;
  title: string;
  errorType: string;
  stack: string[];
  project: string;
  message: string;
  cause: string;
  solution: string;
  code: string;
  author: string;
  authorId: string;
  date: string;
  updatedAt: string;
  review: string;
  language: string;
  framework: string;
  version: string;
  environment: string;
  reproduction: string;
  tags: string[];
  visibility: string;
  status: '해결 중' | '해결 완료' | '재검토' | '보류';
  severity: '낮음' | '보통' | '높음' | '긴급';
  assignee: string;
  resolvedAt: string | null;
  viewCount: number;
  helpfulCount: number;
  occurrenceCount: number;
  attachments: string[];
  relatedPostIds: number[];
}

export type DevelopmentSupportCategoryCode = 'FRONTEND' | 'BACKEND' | 'DATABASE' | 'INFRA_DEPLOY' | 'VERSION_CONTROL' | 'AUTH_SECURITY' | 'ETC';
