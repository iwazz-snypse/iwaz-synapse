import type { MaintenanceEvent, ServerLogEntry } from '../types';

export const serverLogs: ServerLogEntry[] = [
  { id: 'LOG-001', serverId: 'asset-66', serverName: 'ai-train-01', level: 'WARN', occurredAt: '2026-08-05T16:42:00+09:00', message: 'GPU 메모리 사용률이 90%를 초과했습니다.', source: 'training-worker' },
  { id: 'LOG-002', serverId: 'asset-65', serverName: 'ai-inference-02', level: 'INFO', occurredAt: '2026-08-05T16:35:00+09:00', message: '상태 점검이 완료되었습니다.', source: 'health-check' },
  { id: 'LOG-003', serverId: 'asset-217', serverName: 'data-process-01', level: 'WARN', occurredAt: '2026-08-05T15:58:00+09:00', message: '작업 처리 시간이 제한 기준을 초과했습니다.', source: 'batch-processor' },
  { id: 'LOG-004', serverId: 'asset-218', serverName: 'web-service-01', level: 'ERROR', occurredAt: '2026-08-05T15:21:00+09:00', message: '컨테이너 응답 지연이 감지되었습니다.', source: 'portal-builder' },
  { id: 'LOG-005', serverId: 'asset-212', serverName: 'dev-gpu-02', level: 'INFO', occurredAt: '2026-08-05T14:46:00+09:00', message: '서비스 프로세스가 재시작되었습니다.', source: 'process-manager' },
  { id: 'LOG-006', serverId: 'asset-120', serverName: 'legacy-node-120', level: 'CRITICAL', occurredAt: '2026-08-05T13:17:00+09:00', message: '서버 비가동 상태가 지속되고 있습니다.', source: 'asset-monitor' },
  { id: 'LOG-007', serverId: 'asset-232', serverName: 'compute-node-232', level: 'WARN', occurredAt: '2026-08-04T18:12:00+09:00', message: '메모리 사용률이 주의 기준을 초과했습니다.', source: 'resource-monitor' },
  { id: 'LOG-008', serverId: 'asset-66', serverName: 'ai-train-01', level: 'INFO', occurredAt: '2026-08-03T09:05:00+09:00', message: '학습 작업 체크포인트 저장이 완료되었습니다.', source: 'training-worker' }
];

export const maintenanceEvents: MaintenanceEvent[] = [
  { id: 'MT-001', title: 'AI 학습 서버 냉각 계통 점검', serverIds: ['asset-66'], type: '정기 점검', owner: '담당자 A', scheduledAt: '2026-08-07T19:00:00+09:00', durationMinutes: 90, status: '예정', description: '팬과 온도 센서를 확인하고 GPU 부하 상태를 점검합니다.', alerts: [{ id: 'MA-001', type: '점검 예정', message: '점검 시작 전에 실행 중인 학습 작업을 확인해 주세요.', occurredAt: '2026-08-05T10:00:00+09:00', severity: 'info' }] },
  { id: 'MT-002', title: '웹 서비스 컨테이너 응답 점검', serverIds: ['asset-218'], type: '장애 점검', owner: '담당자 D', scheduledAt: '2026-08-05T17:30:00+09:00', durationMinutes: 45, status: '진행 중', description: '응답 지연 원인과 컨테이너 자원 제한을 확인합니다.', alerts: [{ id: 'MA-002', type: '점검 지연', message: '선행 배포 작업으로 점검 시작이 30분 지연되었습니다.', occurredAt: '2026-08-05T17:20:00+09:00', severity: 'warning' }] },
  { id: 'MT-003', title: '비가동 서버 하드웨어 확인', serverIds: ['asset-120'], type: '장애 점검', owner: '담당자 I', scheduledAt: '2026-08-06T10:00:00+09:00', durationMinutes: 60, status: '예정', description: '부팅 오류와 메모리 장착 상태를 확인합니다.', alerts: [{ id: 'MA-003', type: '서버 비가동', message: '서버가 비가동 상태이므로 담당자 확인이 필요합니다.', occurredAt: '2026-08-05T13:17:00+09:00', severity: 'danger' }] },
  { id: 'MT-004', title: '데이터 처리 서버 저장장치 점검', serverIds: ['asset-217'], type: '자원 점검', owner: '담당자 C', scheduledAt: '2026-08-02T09:00:00+09:00', durationMinutes: 50, status: '완료', description: '저장장치 사용률과 배치 작업 결과를 확인했습니다.', alerts: [{ id: 'MA-004', type: '점검 완료', message: '점검이 완료되었으며 후속 조치가 없습니다.', occurredAt: '2026-08-02T10:02:00+09:00', severity: 'normal' }] }
];
