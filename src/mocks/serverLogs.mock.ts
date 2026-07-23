import type { ServerLog } from '../types/workSummary';

export const serverLogs: ServerLog[] = [
  { id: 'LOG-001', serverId: 1, level: 'INFO', occurredAt: '2026-07-23 16:20', summary: '가상 상태 점검이 정상 완료되었습니다.' },
  { id: 'LOG-002', serverId: 2, level: 'WARN', occurredAt: '2026-07-23 16:18', summary: '가상 메모리 사용률이 주의 기준을 초과했습니다.' },
  { id: 'LOG-003', serverId: 3, level: 'CRITICAL', occurredAt: '2026-07-23 16:17', summary: '가상 네트워크 응답 확인에 실패했습니다.' },
  { id: 'LOG-004', serverId: 3, level: 'ERROR', occurredAt: '2026-07-23 16:15', summary: '가상 문서 처리 작업이 제한 시간 내 완료되지 않았습니다.' }
];
