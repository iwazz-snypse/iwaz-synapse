import { describe, expect, it } from 'vitest';
import { serverAssets } from '../data/infrastructure';
import { createInfrastructureSnapshot, getResourceStatus } from '../services/infrastructureSimulator';
import { getAssetStatus, getPeakResourceUsage } from '../services/infrastructureStatus';

describe('infrastructure simulator', () => {
  it('keeps a deterministic snapshot for the same tick', () => {
    expect(createInfrastructureSnapshot(serverAssets, 3)).toEqual(createInfrastructureSnapshot(serverAssets, 3));
  });

  it('does not expose resource numbers for a broken server', () => {
    const broken = createInfrastructureSnapshot(serverAssets, 1).find((item) => item.assetStatus === 'BROKEN');
    expect(broken).toMatchObject({ cpuUsage: null, memoryUsage: null, gpuUsage: null, diskUsage: null, resourceStatus: 'UNAVAILABLE' });
  });

  it('does not create GPU usage for servers without a GPU', () => {
    const snapshot = createInfrastructureSnapshot(serverAssets, 2);
    snapshot.filter((item) => !item.gpuCount).forEach((item) => expect(item.gpuUsage).toBeNull());
  });

  it('keeps every resource value in range and synchronizes update timestamps', () => {
    const snapshot = createInfrastructureSnapshot(serverAssets, 4);
    expect(new Set(snapshot.map((item) => item.updatedAt)).size).toBe(1);
    snapshot.forEach((server) => {
      [server.cpuUsage, server.memoryUsage, server.gpuUsage, server.gpuMemoryUsage, server.diskUsage]
        .filter((value): value is number => value !== null)
        .forEach((value) => expect(value).toBeGreaterThanOrEqual(0));
      [server.cpuUsage, server.memoryUsage, server.gpuUsage, server.gpuMemoryUsage, server.diskUsage]
        .filter((value): value is number => value !== null)
        .forEach((value) => expect(value).toBeLessThanOrEqual(100));
    });
  });

  it('uses the highest resource risk for status', () => {
    expect(getResourceStatus({ assetStatus: 'IN_USE', cpuUsage: 42, memoryUsage: 78, gpuUsage: 35, diskUsage: 60 })).toBe('WARNING');
    expect(getResourceStatus({ assetStatus: 'IN_USE', cpuUsage: 92, memoryUsage: 45, gpuUsage: null, diskUsage: 61 })).toBe('OVERLOADED');
  });

  it('derives the asset health state from the shared server fields', () => {
    const snapshot = createInfrastructureSnapshot(serverAssets, 2);
    const broken = snapshot.find((server) => server.id === 'asset-120')!;
    const normal = snapshot.find((server) => server.id === 'asset-66')!;
    expect(getAssetStatus(broken)).toBe('BROKEN');
    expect(getAssetStatus(normal)).toBe('NORMAL');
    expect(getAssetStatus({ assetStatus: 'MAINTENANCE' })).toBe('MAINTENANCE');
  });

  it('uses the highest measured resource and excludes missing GPU values', () => {
    const snapshot = createInfrastructureSnapshot(serverAssets, 2);
    const noGpu = snapshot.find((server) => server.id === 'asset-112')!;
    const broken = snapshot.find((server) => server.id === 'asset-120')!;
    expect(getPeakResourceUsage(noGpu)).toBe(Math.max(noGpu.cpuUsage!, noGpu.memoryUsage!, noGpu.diskUsage!));
    expect(getPeakResourceUsage(broken)).toBeNull();
  });
});
