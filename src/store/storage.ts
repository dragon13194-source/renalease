import { DailyCheckState, RenalEaseState, UndoItem } from '../types';

export const STORAGE_KEY = 'renalease_state_v1';
export const SCHEMA_VERSION = 1;
export const MAX_UNDO_HISTORY = 25;

export function createDefaultDailyCheck(): DailyCheckState {
  return {
    morningWeightDone: false,
    bindersWithMealsDone: false,
    dailyFluidCheckDone: false,
    binders: {
      breakfast: false,
      lunch: false,
      dinner: false,
      snack: false,
    },
  };
}

/**
 * Creates a clean initial state with ZERO hard-coded medical limits.
 */
export function createEmptyState(): RenalEaseState {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      displayName: '',
      modality: 'HD',
      unitSystem: 'imperial',
      displayMode: 'standard',
      disclaimerAccepted: false,
      disclaimerAcceptedAt: null,
      onboardingCompleted: false,
      emergencyContactName: '',
      emergencyContactPhone: '',
      dialysisCenterName: '',
      dialysisCenterPhone: '',
      allergies: '',
      accessType: '',
    },
    targets: {
      dailyFluidMl: null,
      sodiumMg: null,
      potassiumMg: null,
      phosphorusMg: null,
      proteinG: null,
      dryWeightKg: null,
    },
    fluidLogs: [],
    foodLogs: [],
    dailyChecks: {},
    dialysisSessions: [],
    labEntries: [],
    medications: [],
    syncedVitals: [],
    watchQuickLog: {
      pinned: false,
      reminderIntervalHours: 0,
      presetsOz: [4, 8, 12],
      presetsMl: [120, 240, 350],
    },
    healthConnect: {
      lastSyncedAt: null,
      lastSyncSummary: null,
    },
  };
}

export function cloneState(state: RenalEaseState): RenalEaseState {
  return JSON.parse(JSON.stringify(state)) as RenalEaseState;
}

export function normalizeState(raw: unknown): RenalEaseState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<RenalEaseState>;
  const base = createEmptyState();

  if (typeof candidate.schemaVersion !== 'number' && !candidate.profile && !candidate.targets) {
    return null;
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      ...base.profile,
      ...(candidate.profile && typeof candidate.profile === 'object' ? candidate.profile : {}),
    },
    targets: {
      ...base.targets,
      ...(candidate.targets && typeof candidate.targets === 'object' ? candidate.targets : {}),
    },
    fluidLogs: Array.isArray(candidate.fluidLogs) ? candidate.fluidLogs : [],
    foodLogs: Array.isArray(candidate.foodLogs) ? candidate.foodLogs : [],
    dailyChecks:
      candidate.dailyChecks && typeof candidate.dailyChecks === 'object'
        ? candidate.dailyChecks
        : {},
    dialysisSessions: Array.isArray(candidate.dialysisSessions) ? candidate.dialysisSessions : [],
    labEntries: Array.isArray(candidate.labEntries) ? candidate.labEntries : [],
    medications: Array.isArray(candidate.medications) ? candidate.medications : [],
    syncedVitals: Array.isArray(candidate.syncedVitals) ? candidate.syncedVitals : [],
    watchQuickLog: {
      ...base.watchQuickLog,
      ...(candidate.watchQuickLog && typeof candidate.watchQuickLog === 'object'
        ? candidate.watchQuickLog
        : {}),
    },
    healthConnect: {
      ...base.healthConnect,
      ...(candidate.healthConnect && typeof candidate.healthConnect === 'object'
        ? candidate.healthConnect
        : {}),
    },
  };
}

export function loadState(): RenalEaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    return normalizeState(parsed) ?? createEmptyState();
  } catch {
    return createEmptyState();
  }
}

export function saveState(state: RenalEaseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable or full in restricted environments
  }
}

export function pushUndoItem(
  stack: UndoItem[],
  message: string,
  previousState: RenalEaseState
): UndoItem[] {
  const item: UndoItem = {
    id: `undo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    message,
    previousState: cloneState(previousState),
    createdAt: Date.now(),
  };
  return [item, ...stack].slice(0, MAX_UNDO_HISTORY);
}

export function popUndoItem(stack: UndoItem[]): {
  restoredState: RenalEaseState | null;
  nextStack: UndoItem[];
  undoneMessage: string | null;
} {
  if (stack.length === 0) {
    return { restoredState: null, nextStack: [], undoneMessage: null };
  }
  const [latest, ...rest] = stack;
  return {
    restoredState: cloneState(latest.previousState),
    nextStack: rest,
    undoneMessage: latest.message,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
