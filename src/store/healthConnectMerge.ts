import { HealthConnectSyncResult } from '../native/plugins';
import { FluidLogEntry, RenalEaseState, SyncedVitalEntry } from '../types';
import { getLocalDateKey } from './calculations';

export interface MergeSyncCounts {
  newHydrations: number;
  newWeights: number;
  newBloodPressures: number;
  newHeartRates: number;
}

function isoToLocalDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return getLocalDateKey();
  }
  return getLocalDateKey(parsed);
}

/**
 * Pure, deduplicating merger for Health Connect 7-day records (Samsung Health / Galaxy Watch).
 * Deduplicates by Health Connect record ID (externalId) and timestamp/amount fallback.
 */
export function mergeHealthConnectData(
  prev: RenalEaseState,
  sync: HealthConnectSyncResult
): { nextState: RenalEaseState; counts: MergeSyncCounts } {
  const existingFluidExtIds = new Set(
    prev.fluidLogs.map((f) => f.externalId).filter((x): x is string => Boolean(x))
  );
  const existingFluidKeys = new Set(
    prev.fluidLogs.map((f) => `${f.timestamp.slice(0, 16)}_${Math.round(f.amountMl)}`)
  );

  const addedFluids: FluidLogEntry[] = [];
  for (const h of sync.hydrations || []) {
    // Skip records originally written by RenalEase itself to avoid double-counting
    if (h.source === 'com.renalease.app') continue;
    if (!Number.isFinite(h.volumeMl) || h.volumeMl <= 0) continue;
    const dedupKey = `${h.timestamp.slice(0, 16)}_${Math.round(h.volumeMl)}`;
    if (existingFluidExtIds.has(h.id) || existingFluidKeys.has(dedupKey)) continue;

    existingFluidExtIds.add(h.id);
    existingFluidKeys.add(dedupKey);
    addedFluids.push({
      id: `hc_fl_${h.id}`,
      externalId: h.id,
      source: h.source,
      date: isoToLocalDate(h.timestamp),
      timestamp: h.timestamp,
      label: 'Water (Health Connect)',
      amountMl: Math.round(h.volumeMl * 10) / 10,
    });
  }

  const existingVitalExtIds = new Set(prev.syncedVitals.map((v) => v.externalId));
  const existingVitalKeys = new Set(
    prev.syncedVitals.map((v) => `${v.type}_${v.timestamp.slice(0, 16)}`)
  );

  const addedVitals: SyncedVitalEntry[] = [];
  let newWeights = 0;
  let newBloodPressures = 0;
  let newHeartRates = 0;

  for (const w of sync.weights || []) {
    const key = `weight_${w.timestamp.slice(0, 16)}`;
    if (existingVitalExtIds.has(w.id) || existingVitalKeys.has(key)) continue;
    existingVitalExtIds.add(w.id);
    existingVitalKeys.add(key);
    addedVitals.push({
      id: `hc_w_${w.id}`,
      externalId: w.id,
      date: isoToLocalDate(w.timestamp),
      timestamp: w.timestamp,
      type: 'weight',
      weightKg: w.weightKg,
      source: w.source,
    });
    newWeights += 1;
  }

  for (const bp of sync.bloodPressures || []) {
    const key = `bp_${bp.timestamp.slice(0, 16)}`;
    if (existingVitalExtIds.has(bp.id) || existingVitalKeys.has(key)) continue;
    existingVitalExtIds.add(bp.id);
    existingVitalKeys.add(key);
    addedVitals.push({
      id: `hc_bp_${bp.id}`,
      externalId: bp.id,
      date: isoToLocalDate(bp.timestamp),
      timestamp: bp.timestamp,
      type: 'bp',
      systolic: bp.systolic,
      diastolic: bp.diastolic,
      source: bp.source,
    });
    newBloodPressures += 1;
  }

  for (const hr of sync.heartRates || []) {
    const key = `heartRate_${hr.timestamp.slice(0, 16)}`;
    if (existingVitalExtIds.has(hr.id) || existingVitalKeys.has(key)) continue;
    existingVitalExtIds.add(hr.id);
    existingVitalKeys.add(key);
    addedVitals.push({
      id: `hc_hr_${hr.id}`,
      externalId: hr.id,
      date: isoToLocalDate(hr.timestamp),
      timestamp: hr.timestamp,
      type: 'heartRate',
      bpm: hr.bpm,
      minBpm: hr.minBpm,
      maxBpm: hr.maxBpm,
      source: hr.source,
    });
    newHeartRates += 1;
  }

  const totalNew = addedFluids.length + newWeights + newBloodPressures + newHeartRates;
  const summary =
    totalNew > 0
      ? `Imported ${addedFluids.length} water, ${newWeights} weight, ${newBloodPressures} BP, ${newHeartRates} heart rate`
      : 'Up to date — no new records in the last 7 days';

  const mergedFluids = [...addedFluids, ...prev.fluidLogs].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
  const mergedVitals = [...addedVitals, ...prev.syncedVitals]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 200);

  return {
    nextState: {
      ...prev,
      fluidLogs: mergedFluids,
      syncedVitals: mergedVitals,
      healthConnect: {
        lastSyncedAt: sync.syncedAt,
        lastSyncSummary: summary,
      },
    },
    counts: {
      newHydrations: addedFluids.length,
      newWeights,
      newBloodPressures,
      newHeartRates,
    },
  };
}
