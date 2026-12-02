import type { ResourceStatus, RuntimeServerAsset, ServerAsset } from '../types';

export type AssetHealthStatus = 'NORMAL' | 'MAINTENANCE' | 'BROKEN';

export const assetStatusLabels: Record<AssetHealthStatus, string> = {
  NORMAL: '정상',
  MAINTENANCE: '점검',
  BROKEN: '고장'
};

export const resourceStatusLabels: Record<ResourceStatus, string> = {
  AVAILABLE: '여유',
  NORMAL: '보통',
  WARNING: '주의',
  OVERLOADED: '과부하',
  UNAVAILABLE: '측정 불가'
};

export function getAssetStatus(server: Pick<ServerAsset, 'assetStatus'>): AssetHealthStatus {
  if (server.assetStatus === 'BROKEN') return 'BROKEN';
  if (server.assetStatus === 'MAINTENANCE') return 'MAINTENANCE';
  return 'NORMAL';
}

export function getPeakResourceUsage(server: RuntimeServerAsset): number | null {
  if (server.resourceStatus === 'UNAVAILABLE' || getAssetStatus(server) === 'BROKEN') return null;
  const values = [server.cpuUsage, server.memoryUsage, server.diskUsage];
  if (server.gpuCount) values.push(server.gpuUsage, server.gpuMemoryUsage);
  const measured = values.filter((value): value is number => typeof value === 'number');
  return measured.length ? Math.max(...measured) : null;
}
