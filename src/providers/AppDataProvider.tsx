import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { initialAutomationCandidates, initialAutomationRequests } from '../data/automation/records';
import { currentUser, recentWikiQuestions } from '../data/currentUser';
import { projectAssignments, runningPrograms, serverAssets } from '../data/infrastructure';
import { maintenanceEvents, serverLogs } from '../data/infrastructureOperations';
import { workActivities, workIssues } from '../data/workActivity/activities';
import { createInfrastructureSnapshot } from '../services/infrastructureSimulator';
import { readStoredState, writeStoredState } from '../services/storageRepository';
import type { RuntimeServerAsset } from '../types';
import type { AutomationCandidateRecord, AutomationRequestRecord, AutomationRequestStatus } from '../types/workspace';

interface PersistedWorkspaceState {
  candidates: AutomationCandidateRecord[];
  requests: AutomationRequestRecord[];
}

export interface RequestDraft {
  candidateId?: string;
  name: string;
  project: string;
  currentProcess: string;
  repeatFrequency: string;
  problem: string;
  expectedEffect: string;
  estimatedSavingMinutes: number;
  priority: '높음' | '보통' | '낮음';
}

interface AppDataContextValue {
  servers: RuntimeServerAsset[];
  serverHistory: Record<string, Array<{ at: string; cpu: number | null; memory: number | null; gpu: number | null; gpuMemory: number | null; disk: number | null }>>;
  projects: typeof projectAssignments;
  programs: typeof runningPrograms;
  serverLogs: typeof serverLogs;
  maintenanceEvents: typeof maintenanceEvents;
  currentUser: typeof currentUser;
  assignedServers: RuntimeServerAsset[];
  recentWikiQuestions: typeof recentWikiQuestions;
  activities: typeof workActivities;
  issues: typeof workIssues;
  candidates: AutomationCandidateRecord[];
  requests: AutomationRequestRecord[];
  requestDraft: RequestDraft | null;
  prepareRequest: (candidateId: string) => void;
  clearRequestDraft: () => void;
  createRequest: (draft: RequestDraft) => string;
  excludeCandidate: (candidateId: string) => void;
  updateRequestStatus: (requestId: string, status: AutomationRequestStatus) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);
const initialPersistedState: PersistedWorkspaceState = { candidates: initialAutomationCandidates, requests: initialAutomationRequests };

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [tick, setTick] = useState(0);
  const [workspace, setWorkspace] = useState<PersistedWorkspaceState>(() => {
    const stored = readStoredState(initialPersistedState);
    return Array.isArray(stored?.candidates) && Array.isArray(stored?.requests) ? stored : initialPersistedState;
  });
  const [requestDraft, setRequestDraft] = useState<RequestDraft | null>(null);
  const servers = useMemo(() => createInfrastructureSnapshot(serverAssets, tick), [tick]);
  const assignedServers = useMemo(() => servers.filter((server) => currentUser.assignedServerIds.includes(server.id as typeof currentUser.assignedServerIds[number])), [servers]);
  const programs = useMemo(() => runningPrograms.map((program) => program.id === 'PG-004' ? { ...program, status: tick % 3 === 0 ? 'CHECK_REQUIRED' as const : 'RUNNING' as const } : program), [tick]);
  const [serverHistory, setServerHistory] = useState<AppDataContextValue['serverHistory']>({});

  useEffect(() => {
    const intervalId = window.setInterval(() => setTick((value) => value + 1), 5000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => writeStoredState(workspace), [workspace]);

  useEffect(() => {
    setServerHistory((current) => {
      const next = { ...current };
      servers.forEach((server) => {
        next[server.id] = [...(next[server.id] || []), {
          at: server.updatedAt,
          cpu: server.cpuUsage,
          memory: server.memoryUsage,
          gpu: server.gpuUsage,
          gpuMemory: server.gpuMemoryUsage,
          disk: server.diskUsage
        }].slice(-12);
      });
      return next;
    });
  }, [servers]);

  const prepareRequest = (candidateId: string) => {
    const candidate = workspace.candidates.find((item) => item.id === candidateId);
    if (!candidate) return;
    setRequestDraft({
      candidateId: candidate.id,
      name: candidate.name,
      project: candidate.project,
      currentProcess: `${candidate.activityType} 업무를 담당자가 반복 수행하고 결과를 직접 정리합니다.`,
      repeatFrequency: candidate.repeatFrequency,
      problem: candidate.evidence,
      expectedEffect: candidate.recommendation,
      estimatedSavingMinutes: candidate.estimatedSavingMinutes,
      priority: candidate.priority
    });
  };

  const createRequest = (draft: RequestDraft) => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const requestId = `AR-${String(Date.now()).slice(-6)}`;
    const request: AutomationRequestRecord = {
      id: requestId,
      ...draft,
      requester: '사용자',
      department: '제품개발팀',
      attachments: [],
      assignee: '담당자 미지정',
      status: '접수',
      reviewComment: '',
      createdAt: date,
      updatedAt: date,
      history: [{ id: `RH-${Date.now()}`, occurredAt: now.toISOString(), type: '상태 변경', from: '', to: '접수', detail: '요청이 접수되었습니다.' }],
      executions: []
    };
    setWorkspace((current) => ({
      candidates: current.candidates.map((candidate) => candidate.id === draft.candidateId ? { ...candidate, status: '요청 전환' } : candidate),
      requests: [request, ...current.requests]
    }));
    setRequestDraft(null);
    return requestId;
  };

  const excludeCandidate = (candidateId: string) => setWorkspace((current) => ({ ...current, candidates: current.candidates.map((candidate) => candidate.id === candidateId ? { ...candidate, status: '제외' } : candidate) }));

  const updateRequestStatus = (requestId: string, status: AutomationRequestStatus) => {
    const now = new Date();
    setWorkspace((current) => ({ ...current, requests: current.requests.map((request) => request.id === requestId ? {
      ...request,
      status,
      updatedAt: now.toISOString().slice(0, 10),
      history: [...request.history, { id: `RH-${Date.now()}`, occurredAt: now.toISOString(), type: '상태 변경', from: request.status, to: status, detail: `${status} 상태로 변경했습니다.` }],
      executions: status === '적용 완료' && !request.executions.length ? [{
        id: `EX-${Date.now()}`,
        executedAt: now.toISOString(),
        target: request.name,
        totalCount: 10,
        successCount: 10,
        failedCount: 0,
        automatedMinutes: Math.max(1, Math.round(request.estimatedSavingMinutes * 0.1)),
        manualEstimatedMinutes: request.estimatedSavingMinutes + Math.max(1, Math.round(request.estimatedSavingMinutes * 0.1)),
        savedMinutes: request.estimatedSavingMinutes,
        outputs: [`${request.name.replaceAll(' ', '_')}_결과.xlsx`]
      }] : status === '적용 완료' ? request.executions : []
    } : request) }));
  };

  const value = useMemo<AppDataContextValue>(() => ({
    servers, serverHistory, projects: projectAssignments, programs, serverLogs, maintenanceEvents,
    currentUser, assignedServers, recentWikiQuestions,
    activities: workActivities, issues: workIssues,
    candidates: workspace.candidates, requests: workspace.requests, requestDraft,
    prepareRequest, clearRequestDraft: () => setRequestDraft(null), createRequest, excludeCandidate, updateRequestStatus
  }), [servers, assignedServers, serverHistory, programs, workspace, requestDraft]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('AppDataProvider is required.');
  return context;
}
