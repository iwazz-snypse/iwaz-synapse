import type { ResourceStatus, RuntimeServerAsset, ServerAsset } from '../types';

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const wave = (seed: number, tick: number, center: number, amplitude: number) => clamp(center + Math.sin((tick + seed) * 0.72) * amplitude);
const simulatorStartedAt = Date.now();

type ResourceStatusInput = Pick<RuntimeServerAsset, 'assetStatus' | 'cpuUsage' | 'memoryUsage' | 'gpuUsage' | 'diskUsage'> & { gpuMemoryUsage?: number | null };
export function getResourceStatus(server: ResourceStatusInput): ResourceStatus {
  if (server.assetStatus === 'BROKEN') return 'UNAVAILABLE';
  const values = [server.cpuUsage, server.memoryUsage, server.gpuUsage, server.gpuMemoryUsage, server.diskUsage].filter((value): value is number => typeof value === 'number');
  if (!values.length) return 'UNAVAILABLE';
  const maximum = Math.max(...values);
  if (maximum >= 90) return 'OVERLOADED';
  if (maximum >= 75) return 'WARNING';
  if (maximum >= 50) return 'NORMAL';
  return 'AVAILABLE';
}

export function createInfrastructureSnapshot(assets: ServerAsset[], tick: number): RuntimeServerAsset[] {
  const snapshotAt = new Date(simulatorStartedAt + tick * 5000).toISOString();
  return assets.map((asset, index) => {
    if (asset.assetStatus === 'BROKEN') return { ...asset, cpuUsage: null, memoryUsage: null, gpuUsage: null, gpuMemoryUsage: null, diskUsage: null, resourceStatus: 'UNAVAILABLE', updatedAt: snapshotAt };
    const isTrainingServer = ['asset-65', 'asset-66'].includes(asset.id);
    const isIdle = ['asset-112', 'asset-210'].includes(asset.id) || asset.operationalStatus === 'IDLE' || asset.assetStatus === 'UNUSED';
    const center = isIdle ? 12 : isTrainingServer ? 68 : 38 + index % 4 * 5;
    const next: RuntimeServerAsset = {
      ...asset,
      operationalStatus: isIdle ? 'IDLE' : asset.operationalStatus,
      cpuUsage: wave(index + 1, tick, center, isIdle ? 5 : 13),
      memoryUsage: wave(index + 4, tick, isTrainingServer ? 76 : center + 8, 9),
      gpuUsage: asset.gpuCount ? wave(index + 7, tick, isTrainingServer ? 84 : 42, isTrainingServer ? 9 : 17) : null,
      gpuMemoryUsage: asset.gpuCount ? wave(index + 10, tick, isTrainingServer ? 81 : 46, 8) : null,
      diskUsage: wave(index + 13, tick, 44 + index % 5 * 5, 5),
      resourceStatus: 'AVAILABLE',
      updatedAt: snapshotAt
    };
    return { ...next, resourceStatus: getResourceStatus(next) };
  });
}
