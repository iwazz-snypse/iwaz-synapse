import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { deriveAutomationCandidates, initialAutomationRequests } from '../data/automation/records';
import { currentUser, recentWikiQuestions } from '../data/currentUser';
import { projectAssignments, runningPrograms, serverAssets } from '../data/infrastructure';
import { maintenanceEvents, serverLogs } from '../data/infrastructureOperations';
import { workActivities, workIssues } from '../data/workActivity/activities';
import { createInfrastructureSnapshot } from '../services/infrastructureSimulator';
import { readStoredState, writeStoredState } from '../services/storageRepository';
import type { RuntimeServerAsset } from '../types';
import type { AutomationCandidateRecord, AutomationRequestRecord, AutomationRequestStatus } from '../types/workspace';

interface PersistedWorkspaceState {
  requests: AutomationRequestRecord[];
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
  updateRequestStatus: (requestId: string, status: AutomationRequestStatus) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);
const initialPersistedState: PersistedWorkspaceState = { requests: initialAutomationRequests };

function isCurrentWorkspaceState(value: PersistedWorkspaceState): value is PersistedWorkspaceState {
  return Array.isArray(value?.requests) && value.requests.every((request) =>
    request && typeof request.id === 'string' && typeof request.name === 'string' &&
    typeof request.evidence === 'string' && typeof request.activityType === 'string' &&
    Array.isArray(request.sourceActivityIds) && typeof request.currentMinutes === 'number' &&
    typeof request.detectedAt === 'string' && Array.isArray(request.history) && Array.isArray(request.executions)
  );
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [tick, setTick] = useState(0);
  const [workspace, setWorkspace] = useState<PersistedWorkspaceState>(() => {
    const stored = readStoredState(initialPersistedState);
    return isCurrentWorkspaceState(stored) ? stored : initialPersistedState;
  });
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

  const candidates = useMemo<AutomationCandidateRecord[]>(() => deriveAutomationCandidates(workspace.requests), [workspace.requests]);

  const updateRequestStatus = (requestId: string, status: AutomationRequestStatus) => {
    const now = new Date();
    setWorkspace((current) => ({ ...current, requests: current.requests.map((request) => request.id === requestId ? {
      ...request,
      status,
      reviewedAt: ['수락', '거절', '취소', '확인 완료'].includes(status) ? now.toISOString() : request.reviewedAt,
      reviewedBy: ['수락', '거절', '취소', '확인 완료'].includes(status) ? currentUser.displayName : request.reviewedBy,
      assignee: status === '수락' ? '자동화 담당자' : request.assignee,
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
      }] : request.executions
    } : request) }));
  };

  const value = useMemo<AppDataContextValue>(() => ({
    servers, serverHistory, projects: projectAssignments, programs, serverLogs, maintenanceEvents,
    currentUser, assignedServers, recentWikiQuestions,
    activities: workActivities, issues: workIssues,
    candidates, requests: workspace.requests, updateRequestStatus
  }), [servers, assignedServers, serverHistory, programs, workspace.requests, candidates]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('AppDataProvider is required.');
  return context;
}
