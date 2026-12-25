import { describe, expect, it } from 'vitest';
import {
  computeDailyTotals,
  computeHdWeightChangeKg,
  computePdNetUfMl,
  computeTargetPercent,
  formatFluid,
  formatWeight,
  getNeutralTargetStatus,
  kgToLbs,
  lbsToKg,
  mlToOz,
  ozToMl,
} from './calculations';
import { createEmptyState, popUndoItem, pushUndoItem } from './storage';
import { FluidLogEntry, FoodLogEntry } from '../types';

describe('Phase 2 Core Data Engine', () => {
  it('computes daily fluid and nutrient totals accurately across drinks and foods', () => {
    const fluidLogs: FluidLogEntry[] = [
      { id: '1', date: '2026-12-25', timestamp: '2026-12-25T08:00:00Z', label: 'Water', amountMl: 236.6 },
      { id: '2', date: '2026-12-25', timestamp: '2026-12-25T11:00:00Z', label: 'Ice', amountMl: 118.3 },
      { id: '3', date: '2026-12-24', timestamp: '2026-12-24T09:00:00Z', label: 'Yesterday Water', amountMl: 500 },
    ];
    const foodLogs: FoodLogEntry[] = [
      {
        id: 'f1',
        date: '2026-12-25',
        timestamp: '2026-12-25T12:00:00Z',
        name: 'Chicken Breast',
        servingLabel: '3 oz',
        servings: 1.5,
        sodiumMg: 63,
        potassiumMg: 218,
        phosphorusMg: 194,
        proteinG: 26.4,
        fluidMl: 0,
      },
      {
        id: 'f2',
        date: '2026-12-25',
        timestamp: '2026-12-25T13:00:00Z',
        name: 'Gelatin Cup',
        servingLabel: '1/2 cup',
        servings: 1,
        sodiumMg: 50,
        potassiumMg: 2,
        phosphorusMg: 1,
        proteinG: 1.5,
        fluidMl: 118,
      },
    ];

    const totals = computeDailyTotals(fluidLogs, foodLogs, '2026-12-25');
    expect(totals.fluidFromDrinksMl).toBeCloseTo(354.9, 1);
    expect(totals.fluidFromFoodMl).toBeCloseTo(118, 1);
    expect(totals.totalFluidMl).toBeCloseTo(472.9, 1);
    expect(totals.sodiumMg).toBe(Math.round(63 * 1.5 + 50));
    expect(totals.potassiumMg).toBe(Math.round(218 * 1.5 + 2));
    expect(totals.phosphorusMg).toBe(Math.round(194 * 1.5 + 1));
    expect(totals.proteinG).toBeCloseTo(26.4 * 1.5 + 1.5, 1);
  });

  it('calculates HD weight change (pre - post) and PD net-UF (drain - fill)', () => {
    expect(computeHdWeightChangeKg(75.2, 72.8)).toBe(2.4);
    expect(computeHdWeightChangeKg(72.5, 72.5)).toBe(0);
    expect(computeHdWeightChangeKg(undefined, 72.5)).toBeNull();

    expect(computePdNetUfMl(2000, 2350)).toBe(350);
    expect(computePdNetUfMl(2000, 1850)).toBe(-150);
    expect(computePdNetUfMl(2000, undefined)).toBeNull();
  });

  it('converts units cleanly between oz/lbs and mL/kg', () => {
    const ml = ozToMl(8);
    expect(ml).toBeCloseTo(236.6, 1);
    expect(mlToOz(ml)).toBeCloseTo(8, 1);

    const kg = lbsToKg(160);
    expect(kg).toBeCloseTo(72.57, 1);
    expect(kgToLbs(kg)).toBeCloseTo(160, 0);

    expect(formatFluid(236.6, 'imperial')).toBe('8 oz');
    expect(formatFluid(236.6, 'metric')).toBe('237 mL');
    expect(formatWeight(72.5, 'metric')).toBe('72.5 kg');
    expect(formatWeight(72.5, 'imperial')).toBe('159.8 lbs');
  });

  it('has zero hard-coded medical limits and produces neutral target phrasing', () => {
    const initial = createEmptyState();
    expect(initial.targets.dailyFluidMl).toBeNull();
    expect(initial.targets.sodiumMg).toBeNull();
    expect(initial.targets.potassiumMg).toBeNull();
    expect(initial.targets.phosphorusMg).toBeNull();
    expect(initial.targets.proteinG).toBeNull();
    expect(initial.targets.dryWeightKg).toBeNull();
    expect(initial.profile.disclaimerAccepted).toBe(false);

    expect(computeTargetPercent(1230, 1500)).toBe(82);
    expect(computeTargetPercent(500, null)).toBeNull();
    expect(getNeutralTargetStatus(1230, 1500)).toBe('82% of your daily target logged');
    expect(getNeutralTargetStatus(500, null)).toBe('No daily target entered yet');
  });

  it('pushes and rolls back the Undo stack immutably', () => {
    const s0 = createEmptyState();
    const s1 = {
      ...s0,
      fluidLogs: [
        { id: 'a', date: '2026-12-25', timestamp: '2026-12-25T10:00:00Z', label: 'Water', amountMl: 236.6 },
      ],
    };

    const stack1 = pushUndoItem([], 'Added 8 oz Water', s0);
    const stack2 = pushUndoItem(stack1, 'Added 4 oz Ice', s1);
    expect(stack2).toHaveLength(2);

    const step1 = popUndoItem(stack2);
    expect(step1.undoneMessage).toBe('Added 4 oz Ice');
    expect(step1.restoredState?.fluidLogs).toHaveLength(1);
    expect(step1.nextStack).toHaveLength(1);

    const step2 = popUndoItem(step1.nextStack);
    expect(step2.undoneMessage).toBe('Added 8 oz Water');
    expect(step2.restoredState?.fluidLogs).toHaveLength(0);
    expect(step2.nextStack).toHaveLength(0);

    const step3 = popUndoItem(step2.nextStack);
    expect(step3.restoredState).toBeNull();
  });
});
