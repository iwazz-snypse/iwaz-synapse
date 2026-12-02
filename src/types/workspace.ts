export type ActivityType = '코드 작성' | '코드 수정' | '빌드' | '테스트' | '오류 분석' | '서버 확인' | '모델 학습' | '문서 작성' | '코드 리뷰' | '배포 확인';
export type ActivityStatus = '완료' | '진행 중' | '중단' | '대기';

export interface WorkActivity {
  id: string;
  occurredAt: string;
  user: string;
  program: string;
  project: string;
  type: ActivityType;
  title: string;
  description: string;
  durationMinutes: number;
  status: ActivityStatus;
  issueId?: string;
  repeatCount: number;
  automationCandidateId?: string;
}

export interface WorkIssue {
  id: string;
  title: string;
  message: string;
  type: string;
  program: string;
  project: string;
  firstOccurredAt: string;
  lastOccurredAt: string;
  repeatCount: number;
  resolved: boolean;
  resolution?: string;
  delayMinutes: number;
  manualInterventions: number;
  relatedActivityIds: string[];
  relatedDeveloperPostId?: number;
}

export type CandidateStatus = '검토 대기' | '요청 전환' | '제외';
export interface AutomationCandidateRecord {
  id: string;
  name: string;
  evidence: string;
  project: string;
  activityType: ActivityType;
  activityIds: string[];
  repeatFrequency: string;
  currentMinutes: number;
  estimatedSavingMinutes: number;
  difficulty: '낮음' | '보통' | '높음';
  risk: '낮음' | '보통' | '높음';
  priority: '높음' | '보통' | '낮음';
  recommendation: string;
  detectedAt: string;
  status: CandidateStatus;
}

export type AutomationRequestStatus = '검토 대기' | '수락' | '거절' | '취소' | '분석 중' | '설계 중' | '개발 중' | '테스트 중' | '적용 완료' | '확인 완료';
export interface RequestHistoryEntry {
  id: string;
  occurredAt: string;
  type: '상태 변경' | '담당자 변경' | '검토 의견';
  from?: string;
  to?: string;
  detail: string;
}

export interface AutomationExecution {
  id: string;
  executedAt: string;
  target: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
  automatedMinutes: number;
  manualEstimatedMinutes: number;
  savedMinutes: number;
  outputs: string[];
  failureReason?: string;
  followUp?: string;
}

export interface AutomationRequestRecord {
  id: string;
  candidateId?: string;
  name: string;
  requester: string;
  department: string;
  project: string;
  currentProcess: string;
  repeatFrequency: string;
  problem: string;
  expectedEffect: string;
  estimatedSavingMinutes: number;
  priority: '높음' | '보통' | '낮음';
  attachments: string[];
  assignee: string;
  status: AutomationRequestStatus;
  reviewComment: string;
  evidence: string;
  activityType: ActivityType;
  sourceActivityIds: string[];
  currentMinutes: number;
  difficulty: '낮음' | '보통' | '높음';
  risk: '낮음' | '보통' | '높음';
  recommendation: string;
  detectedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
  history: RequestHistoryEntry[];
  executions: AutomationExecution[];
}
