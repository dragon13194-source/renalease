import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  HealthConnect,
  HealthConnectSyncResult,
  isNativeAndroid,
  PendingQuickLogEntry,
  QuickLogNotification,
} from '../native/plugins';
import {
  BinderMealKey,
  CareTeamTargets,
  DailyCheckState,
  DialysisSession,
  DisplayMode,
  FluidLogEntry,
  FoodLogEntry,
  LabEntry,
  MedicationEntry,
  Modality,
  PatientProfile,
  RenalEaseState,
  UndoItem,
  UnitSystem,
  WatchQuickLogSettings,
} from '../types';
import { computeDailyTotals, formatFluid, getLocalDateKey, ozToMl } from './calculations';
import { createDemoState } from './demoData';
import { mergeHealthConnectData, MergeSyncCounts } from './healthConnectMerge';
import {
  createDefaultDailyCheck,
  createEmptyState,
  generateId,
  loadState,
  normalizeState,
  popUndoItem,
  pushUndoItem,
  saveState,
} from './storage';

const UNDO_TOAST_MS = 6000;

interface RenalEaseContextValue {
  state: RenalEaseState;
  todayKey: string;
  todayCheck: DailyCheckState;
  activeUndo: UndoItem | null;
  undoCount: number;
  acceptDisclaimer: () => void;
  completeOnboarding: (updates?: {
    modality?: Modality;
    unitSystem?: UnitSystem;
    targets?: Partial<CareTeamTargets>;
  }) => void;
  updateProfile: (patch: Partial<PatientProfile>) => void;
  updateTargets: (patch: Partial<CareTeamTargets>) => void;
  updateWatchQuickLog: (patch: Partial<WatchQuickLogSettings>) => void;
  mergeHealthConnectSync: (sync: HealthConnectSyncResult) => MergeSyncCounts;
  cycleDisplayMode: () => void;
  setDisplayMode: (mode: DisplayMode) => void;
  setUnitSystem: (unitSystem: UnitSystem) => void;
  setModality: (modality: Modality) => void;
  addFluidLog: (label: string, amountMl: number, dateKey?: string) => void;
  deleteFluidLog: (id: string) => void;
  addFoodLog: (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => void;
  deleteFoodLog: (id: string) => void;
  toggleDailyCheckItem: (
    key: 'morningWeightDone' | 'bindersWithMealsDone' | 'dailyFluidCheckDone',
    dateKey?: string
  ) => void;
  toggleBinderMeal: (meal: BinderMealKey, dateKey?: string) => void;
  quickLogNextBinder: (dateKey?: string) => void;
  addDialysisSession: (session: Omit<DialysisSession, 'id' | 'timestamp'>) => void;
  deleteDialysisSession: (id: string) => void;
  addLabEntry: (entry: Omit<LabEntry, 'id'>) => void;
  deleteLabEntry: (id: string) => void;
  addMedication: (entry: Omit<MedicationEntry, 'id'>) => void;
  deleteMedication: (id: string) => void;
  loadSampleData: () => void;
  clearAllData: () => void;
  importJsonState: (jsonText: string) => { ok: boolean; error?: string };
  undoLastAction: () => void;
  dismissUndo: () => void;
}

const RenalEaseContext = createContext<RenalEaseContextValue | null>(null);

export function RenalEaseProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RenalEaseState>(() => loadState());
  const [undoStack, setUndoStack] = useState<UndoItem[]>([]);
  const [toastVisible, setToastVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  const todayKey = getLocalDateKey();
  const todayCheck = state.dailyChecks[todayKey] ?? createDefaultDailyCheck();

  const todayTotals = useMemo(
    () => computeDailyTotals(state.fluidLogs, state.foodLogs, todayKey),
    [state.fluidLogs, state.foodLogs, todayKey]
  );

  // Persist to localStorage on every state update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync Bad Visibility DisplayMode to <html> and <meta name="color-scheme">
  useEffect(() => {
    const mode = state.profile.displayMode;
    document.documentElement.setAttribute('data-display-mode', mode);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', mode === 'hc-dark' ? 'dark' : 'light');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        mode === 'hc-dark' ? '#000000' : mode === 'hc-light' ? '#ffffff' : '#eff4f7'
      );
    }
    if (typeof window !== 'undefined' && window.RenalEaseAndroid?.setSystemBarTheme) {
      window.RenalEaseAndroid.setSystemBarTheme(mode);
    }
  }, [state.profile.displayMode]);

  // Keep native Android Phone & Watch quick-log notification synchronized with today's running total
  useEffect(() => {
    if (!isNativeAndroid()) return;
    const { unitSystem } = state.profile;
    const { pinned, reminderIntervalHours, presetsOz, presetsMl } = state.watchQuickLog;
    const activePresetsMl: [number, number, number] =
      unitSystem === 'imperial'
        ? [ozToMl(presetsOz[0]), ozToMl(presetsOz[1]), ozToMl(presetsOz[2])]
        : [presetsMl[0], presetsMl[1], presetsMl[2]];

    QuickLogNotification.updateState({
      totalMl: todayTotals.totalFluidMl,
      targetMl: state.targets.dailyFluidMl,
      unitSystem,
      pinned,
      reminderIntervalHours,
      presetsMl: activePresetsMl,
    }).catch(() => {
      // Non-fatal if notification permission is not yet granted
    });
  }, [
    todayTotals.totalFluidMl,
    state.targets.dailyFluidMl,
    state.profile.unitSystem,
    state.watchQuickLog,
  ]);

  const mergePendingNativeQuickLogs = useCallback((entries: PendingQuickLogEntry[]) => {
    if (!entries || entries.length === 0) return;
    setState((prev) => {
      const existingIds = new Set(prev.fluidLogs.map((f) => f.id));
      const newLogs: FluidLogEntry[] = [];
      for (const item of entries) {
        if (!item?.id || existingIds.has(item.id) || !Number.isFinite(item.amountMl)) continue;
        existingIds.add(item.id);
        newLogs.push({
          id: item.id,
          externalId: item.id,
          source: 'watch-quicklog',
          date: item.date || getLocalDateKey(),
          timestamp: item.timestamp || new Date().toISOString(),
          label: item.label || 'Water (Quick-Log)',
          amountMl: item.amountMl,
        });
      }
      if (newLogs.length === 0) return prev;
      return {
        ...prev,
        fluidLogs: [...newLogs, ...prev.fluidLogs].sort((a, b) =>
          b.timestamp.localeCompare(a.timestamp)
        ),
      };
    });
  }, []);

  // Drain native SharedPreferences queue on mount & app resume, and listen for live watch taps
  useEffect(() => {
    if (!isNativeAndroid()) return;

    const drain = () => {
      QuickLogNotification.drainPendingFluidLogs()
        .then((res) => {
          if (res?.entries?.length) {
            mergePendingNativeQuickLogs(res.entries);
          }
        })
        .catch(() => {
          // Ignore if unavailable
        });
    };

    drain();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        drain();
      }
    };
    window.addEventListener('focus', drain);
    document.addEventListener('visibilitychange', onVisibility);

    let removeListener: (() => void) | undefined;
    QuickLogNotification.addListener('fluidQuickLogged', (entry) => {
      mergePendingNativeQuickLogs([entry]);
    })
      .then((handle) => {
        removeListener = () => {
          handle.remove().catch(() => {});
        };
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('focus', drain);
      document.removeEventListener('visibilitychange', onVisibility);
      removeListener?.();
    };
  }, [mergePendingNativeQuickLogs]);

  const scheduleUndoHide = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setToastVisible(true);
    timerRef.current = window.setTimeout(() => {
      setToastVisible(false);
      timerRef.current = null;
    }, UNDO_TOAST_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const commitWithUndo = useCallback(
    (message: string, updater: (prev: RenalEaseState) => RenalEaseState) => {
      setState((prev) => {
        const next = updater(prev);
        setUndoStack((stack) => pushUndoItem(stack, message, prev));
        return next;
      });
      scheduleUndoHide();
    },
    [scheduleUndoHide]
  );

  const acceptDisclaimer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        disclaimerAccepted: true,
        disclaimerAcceptedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (updates?: {
      modality?: Modality;
      unitSystem?: UnitSystem;
      targets?: Partial<CareTeamTargets>;
    }) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          modality: updates?.modality ?? prev.profile.modality,
          unitSystem: updates?.unitSystem ?? prev.profile.unitSystem,
          disclaimerAccepted: true,
          disclaimerAcceptedAt: prev.profile.disclaimerAcceptedAt ?? new Date().toISOString(),
          onboardingCompleted: true,
        },
        targets: {
          ...prev.targets,
          ...(updates?.targets ?? {}),
        },
      }));
    },
    []
  );

  const updateProfile = useCallback((patch: Partial<PatientProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const updateTargets = useCallback((patch: Partial<CareTeamTargets>) => {
    setState((prev) => ({
      ...prev,
      targets: { ...prev.targets, ...patch },
    }));
  }, []);

  const updateWatchQuickLog = useCallback((patch: Partial<WatchQuickLogSettings>) => {
    setState((prev) => ({
      ...prev,
      watchQuickLog: { ...prev.watchQuickLog, ...patch },
    }));
  }, []);

  const mergeHealthConnectSync = useCallback((sync: HealthConnectSyncResult): MergeSyncCounts => {
    let resultCounts: MergeSyncCounts = {
      newHydrations: 0,
      newWeights: 0,
      newBloodPressures: 0,
      newHeartRates: 0,
    };
    setState((prev) => {
      const merged = mergeHealthConnectData(prev, sync);
      resultCounts = merged.counts;
      return merged.nextState;
    });
    return resultCounts;
  }, []);

  const setDisplayMode = useCallback((mode: DisplayMode) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, displayMode: mode },
    }));
  }, []);

  const cycleDisplayMode = useCallback(() => {
    setState((prev) => {
      const order: DisplayMode[] = ['standard', 'hc-dark', 'hc-light'];
      const next = order[(order.indexOf(prev.profile.displayMode) + 1) % order.length];
      return {
        ...prev,
        profile: { ...prev.profile, displayMode: next },
      };
    });
  }, []);

  const setUnitSystem = useCallback((unitSystem: UnitSystem) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, unitSystem },
    }));
  }, []);

  const setModality = useCallback((modality: Modality) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, modality },
    }));
  }, []);

  const addFluidLog = useCallback(
    (label: string, amountMl: number, dateKey?: string) => {
      const targetDate = dateKey ?? getLocalDateKey();
      const nowMs = Date.now();
      const entry: FluidLogEntry = {
        id: generateId('fl'),
        date: targetDate,
        timestamp: new Date(nowMs).toISOString(),
        label,
        amountMl,
      };
      const displayAmt = formatFluid(amountMl, state.profile.unitSystem);
      commitWithUndo(`Added ${displayAmt} ${label}`, (prev) => ({
        ...prev,
        fluidLogs: [entry, ...prev.fluidLogs],
      }));

      // Automatically sync fluid write back to Health Connect (Samsung Health) if permitted
      if (isNativeAndroid() && amountMl > 0) {
        HealthConnect.writeHydration({ volumeMl: amountMl, timestamp: nowMs }).catch(() => {
          // Non-fatal if Health Connect is not connected
        });
      }
    },
    [commitWithUndo, state.profile.unitSystem]
  );

  const deleteFluidLog = useCallback(
    (id: string) => {
      const target = state.fluidLogs.find((f) => f.id === id);
      const label = target
        ? `${formatFluid(target.amountMl, state.profile.unitSystem)} ${target.label}`
        : 'fluid log';
      commitWithUndo(`Removed ${label}`, (prev) => ({
        ...prev,
        fluidLogs: prev.fluidLogs.filter((f) => f.id !== id),
      }));
    },
    [commitWithUndo, state.fluidLogs, state.profile.unitSystem]
  );

  const addFoodLog = useCallback(
    (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => {
      const full: FoodLogEntry = {
        ...entry,
        id: generateId('fd'),
        timestamp: new Date().toISOString(),
      };
      commitWithUndo(`Added ${entry.name}`, (prev) => ({
        ...prev,
        foodLogs: [full, ...prev.foodLogs],
      }));
    },
    [commitWithUndo]
  );

  const deleteFoodLog = useCallback(
    (id: string) => {
      const target = state.foodLogs.find((f) => f.id === id);
      commitWithUndo(`Removed ${target ? target.name : 'food item'}`, (prev) => ({
        ...prev,
        foodLogs: prev.foodLogs.filter((f) => f.id !== id),
      }));
    },
    [commitWithUndo, state.foodLogs]
  );

  const toggleDailyCheckItem = useCallback(
    (
      key: 'morningWeightDone' | 'bindersWithMealsDone' | 'dailyFluidCheckDone',
      dateKey?: string
    ) => {
      const dk = dateKey ?? getLocalDateKey();
      setState((prev) => {
        const existing = prev.dailyChecks[dk] ?? createDefaultDailyCheck();
        return {
          ...prev,
          dailyChecks: {
            ...prev.dailyChecks,
            [dk]: {
              ...existing,
              [key]: !existing[key],
            },
          },
        };
      });
    },
    []
  );

  const toggleBinderMeal = useCallback(
    (meal: BinderMealKey, dateKey?: string) => {
      const dk = dateKey ?? getLocalDateKey();
      const mealNames: Record<BinderMealKey, string> = {
        breakfast: 'Breakfast',
        lunch: 'Lunch',
        dinner: 'Dinner',
        snack: 'Snack',
      };
      const existing = state.dailyChecks[dk] ?? createDefaultDailyCheck();
      const nextVal = !existing.binders[meal];
      commitWithUndo(
        nextVal ? `Marked ${mealNames[meal]} binder taken` : `Unmarked ${mealNames[meal]} binder`,
        (prev) => {
          const cur = prev.dailyChecks[dk] ?? createDefaultDailyCheck();
          const nextBinders = { ...cur.binders, [meal]: !cur.binders[meal] };
          const allMainMealsDone = nextBinders.breakfast && nextBinders.lunch && nextBinders.dinner;
          return {
            ...prev,
            dailyChecks: {
              ...prev.dailyChecks,
              [dk]: {
                ...cur,
                binders: nextBinders,
                bindersWithMealsDone: allMainMealsDone ? true : cur.bindersWithMealsDone,
              },
            },
          };
        }
      );
    },
    [commitWithUndo, state.dailyChecks]
  );

  const quickLogNextBinder = useCallback(
    (dateKey?: string) => {
      const dk = dateKey ?? getLocalDateKey();
      const cur = state.dailyChecks[dk] ?? createDefaultDailyCheck();
      const order: BinderMealKey[] = ['breakfast', 'lunch', 'dinner', 'snack'];
      const nextMeal = order.find((m) => !cur.binders[m]);
      if (nextMeal) {
        toggleBinderMeal(nextMeal, dk);
      } else {
        commitWithUndo('All 4 meal binders already marked today', (prev) => prev);
      }
    },
    [commitWithUndo, state.dailyChecks, toggleBinderMeal]
  );

  const addDialysisSession = useCallback(
    (session: Omit<DialysisSession, 'id' | 'timestamp'>) => {
      const full: DialysisSession = {
        ...session,
        id: generateId('ses'),
        timestamp: new Date().toISOString(),
      };
      commitWithUndo(
        `Saved ${session.modality} ${session.modality === 'HD' ? 'session' : 'exchange'}`,
        (prev) => ({
          ...prev,
          dialysisSessions: [full, ...prev.dialysisSessions],
        })
      );
    },
    [commitWithUndo]
  );

  const deleteDialysisSession = useCallback(
    (id: string) => {
      const target = state.dialysisSessions.find((s) => s.id === id);
      commitWithUndo(
        `Removed ${target ? `${target.modality} entry (${target.date})` : 'dialysis entry'}`,
        (prev) => ({
          ...prev,
          dialysisSessions: prev.dialysisSessions.filter((s) => s.id !== id),
        })
      );
    },
    [commitWithUndo, state.dialysisSessions]
  );

  const addLabEntry = useCallback(
    (entry: Omit<LabEntry, 'id'>) => {
      const full: LabEntry = {
        ...entry,
        id: generateId('lab'),
      };
      commitWithUndo(`Saved lab report (${entry.date})`, (prev) => ({
        ...prev,
        labEntries: [full, ...prev.labEntries].sort((a, b) => b.date.localeCompare(a.date)),
      }));
    },
    [commitWithUndo]
  );

  const deleteLabEntry = useCallback(
    (id: string) => {
      const target = state.labEntries.find((l) => l.id === id);
      commitWithUndo(`Removed lab report${target ? ` (${target.date})` : ''}`, (prev) => ({
        ...prev,
        labEntries: prev.labEntries.filter((l) => l.id !== id),
      }));
    },
    [commitWithUndo, state.labEntries]
  );

  const addMedication = useCallback(
    (entry: Omit<MedicationEntry, 'id'>) => {
      const full: MedicationEntry = {
        ...entry,
        id: generateId('med'),
      };
      commitWithUndo(`Added medication: ${entry.name}`, (prev) => ({
        ...prev,
        medications: [full, ...prev.medications],
      }));
    },
    [commitWithUndo]
  );

  const deleteMedication = useCallback(
    (id: string) => {
      const target = state.medications.find((m) => m.id === id);
      commitWithUndo(`Removed medication${target ? `: ${target.name}` : ''}`, (prev) => ({
        ...prev,
        medications: prev.medications.filter((m) => m.id !== id),
      }));
    },
    [commitWithUndo, state.medications]
  );

  const loadSampleData = useCallback(() => {
    commitWithUndo('Loaded 30-day sample data', (prev) => ({
      ...createDemoState(prev.profile),
      watchQuickLog: prev.watchQuickLog,
      healthConnect: prev.healthConnect,
    }));
  }, [commitWithUndo]);

  const clearAllData = useCallback(() => {
    commitWithUndo('Cleared all personal logs', (prev) => {
      const fresh = createEmptyState();
      return {
        ...fresh,
        profile: {
          ...fresh.profile,
          displayMode: prev.profile.displayMode,
          unitSystem: prev.profile.unitSystem,
          modality: prev.profile.modality,
          disclaimerAccepted: prev.profile.disclaimerAccepted,
          disclaimerAcceptedAt: prev.profile.disclaimerAcceptedAt,
          onboardingCompleted: prev.profile.onboardingCompleted,
        },
        watchQuickLog: prev.watchQuickLog,
      };
    });
  }, [commitWithUndo]);

  const importJsonState = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        const normalized = normalizeState(parsed);
        if (!normalized) {
          return { ok: false, error: 'File does not look like a valid RenalEase backup.' };
        }
        commitWithUndo('Restored RenalEase JSON backup', (prev) => ({
          ...normalized,
          profile: {
            ...normalized.profile,
            disclaimerAccepted: true,
            disclaimerAcceptedAt:
              normalized.profile.disclaimerAcceptedAt ?? prev.profile.disclaimerAcceptedAt,
            onboardingCompleted: true,
          },
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not read JSON file. Please select a valid .json backup.' };
      }
    },
    [commitWithUndo]
  );

  const undoLastAction = useCallback(() => {
    setUndoStack((stack) => {
      const { restoredState, nextStack } = popUndoItem(stack);
      if (restoredState) {
        setState(restoredState);
      }
      if (nextStack.length === 0) {
        setToastVisible(false);
      }
      return nextStack;
    });
  }, []);

  const dismissUndo = useCallback(() => {
    setToastVisible(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const activeUndo = toastVisible && undoStack.length > 0 ? undoStack[0] : null;

  return (
    <RenalEaseContext.Provider
      value={{
        state,
        todayKey,
        todayCheck,
        activeUndo,
        undoCount: undoStack.length,
        acceptDisclaimer,
        completeOnboarding,
        updateProfile,
        updateTargets,
        updateWatchQuickLog,
        mergeHealthConnectSync,
        cycleDisplayMode,
        setDisplayMode,
        setUnitSystem,
        setModality,
        addFluidLog,
        deleteFluidLog,
        addFoodLog,
        deleteFoodLog,
        toggleDailyCheckItem,
        toggleBinderMeal,
        quickLogNextBinder,
        addDialysisSession,
        deleteDialysisSession,
        addLabEntry,
        deleteLabEntry,
        addMedication,
        deleteMedication,
        loadSampleData,
        clearAllData,
        importJsonState,
        undoLastAction,
        dismissUndo,
      }}
    >
      {children}
    </RenalEaseContext.Provider>
  );
}

export function useRenalEase(): RenalEaseContextValue {
  const ctx = useContext(RenalEaseContext);
  if (!ctx) {
    throw new Error('useRenalEase must be used within a RenalEaseProvider');
  }
  return ctx;
}
