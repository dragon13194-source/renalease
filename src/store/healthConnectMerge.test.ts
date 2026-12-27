import { describe, expect, it } from 'vitest';
import { mergeHealthConnectData } from './healthConnectMerge';
import { createEmptyState } from './storage';

describe('Health Connect Deduplicating Sync Merger', () => {
  it('merges Weight, BP, Heart Rate, and Hydration records and deduplicates repeat syncs', () => {
    const initial = createEmptyState();
    const payload = {
      syncedAt: '2026-12-26T22:00:00Z',
      weights: [
        { id: 'w1', timestamp: '2026-12-26T08:00:00Z', weightKg: 74.2, source: 'com.sec.android.app.shealth' },
      ],
      bloodPressures: [
        { id: 'bp1', timestamp: '2026-12-26T08:05:00Z', systolic: 132, diastolic: 78, source: 'com.sec.android.app.shealth' },
      ],
      heartRates: [
        { id: 'hr1', timestamp: '2026-12-26T08:10:00Z', bpm: 72, minBpm: 68, maxBpm: 76, source: 'com.sec.android.app.shealth' },
      ],
      hydrations: [
        { id: 'h1', timestamp: '2026-12-26T09:00:00Z', volumeMl: 250, source: 'com.sec.android.app.shealth' },
        { id: 'h_self', timestamp: '2026-12-26T10:00:00Z', volumeMl: 236.6, source: 'com.renalease.app' },
      ],
    };

    const first = mergeHealthConnectData(initial, payload);
    expect(first.counts.newHydrations).toBe(1); // skips own com.renalease.app write
    expect(first.counts.newWeights).toBe(1);
    expect(first.counts.newBloodPressures).toBe(1);
    expect(first.counts.newHeartRates).toBe(1);
    expect(first.nextState.fluidLogs).toHaveLength(1);
    expect(first.nextState.syncedVitals).toHaveLength(3);

    // Second sync with identical payload imports 0 duplicates
    const second = mergeHealthConnectData(first.nextState, payload);
    expect(second.counts.newHydrations).toBe(0);
    expect(second.counts.newWeights).toBe(0);
    expect(second.counts.newBloodPressures).toBe(0);
    expect(second.counts.newHeartRates).toBe(0);
    expect(second.nextState.fluidLogs).toHaveLength(1);
    expect(second.nextState.syncedVitals).toHaveLength(3);
  });
});
