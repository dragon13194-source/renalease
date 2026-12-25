import { DailyTotals, FluidLogEntry, FoodLogEntry, UnitSystem } from '../types';

export const ML_PER_OZ = 29.5735;
export const LBS_PER_KG = 2.20462;

export function roundTo(value: number, decimals = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function ozToMl(oz: number): number {
  if (!Number.isFinite(oz)) return 0;
  return roundTo(oz * ML_PER_OZ, 1);
}

export function mlToOz(ml: number): number {
  if (!Number.isFinite(ml)) return 0;
  return roundTo(ml / ML_PER_OZ, 1);
}

export function lbsToKg(lbs: number): number {
  if (!Number.isFinite(lbs)) return 0;
  return roundTo(lbs / LBS_PER_KG, 2);
}

export function kgToLbs(kg: number): number {
  if (!Number.isFinite(kg)) return 0;
  return roundTo(kg * LBS_PER_KG, 1);
}

export function formatFluid(ml: number, unitSystem: UnitSystem): string {
  const safeMl = Number.isFinite(ml) ? ml : 0;
  if (unitSystem === 'imperial') {
    return `${roundTo(safeMl / ML_PER_OZ, 1)} oz`;
  }
  return `${Math.round(safeMl)} mL`;
}

export function formatFluidValue(ml: number, unitSystem: UnitSystem): number {
  const safeMl = Number.isFinite(ml) ? ml : 0;
  return unitSystem === 'imperial' ? roundTo(safeMl / ML_PER_OZ, 1) : Math.round(safeMl);
}

export function fluidUnitLabel(unitSystem: UnitSystem): string {
  return unitSystem === 'imperial' ? 'oz' : 'mL';
}

export function formatWeight(kg: number, unitSystem: UnitSystem): string {
  const safeKg = Number.isFinite(kg) ? kg : 0;
  if (unitSystem === 'imperial') {
    return `${roundTo(safeKg * LBS_PER_KG, 1)} lbs`;
  }
  return `${roundTo(safeKg, 1)} kg`;
}

export function formatWeightValue(kg: number, unitSystem: UnitSystem): number {
  const safeKg = Number.isFinite(kg) ? kg : 0;
  return unitSystem === 'imperial' ? roundTo(safeKg * LBS_PER_KG, 1) : roundTo(safeKg, 1);
}

export function weightUnitLabel(unitSystem: UnitSystem): string {
  return unitSystem === 'imperial' ? 'lbs' : 'kg';
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateKey(daysOffset: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + daysOffset);
  return getLocalDateKey(d);
}

export function computeDailyTotals(
  fluidLogs: FluidLogEntry[],
  foodLogs: FoodLogEntry[],
  dateKey: string
): DailyTotals {
  const dayFluids = fluidLogs.filter((entry) => entry.date === dateKey);
  const dayFoods = foodLogs.filter((entry) => entry.date === dateKey);

  const fluidFromDrinksMl = dayFluids.reduce(
    (sum, item) => sum + (Number.isFinite(item.amountMl) ? item.amountMl : 0),
    0
  );

  let fluidFromFoodMl = 0;
  let sodiumMg = 0;
  let potassiumMg = 0;
  let phosphorusMg = 0;
  let proteinG = 0;

  for (const item of dayFoods) {
    const mult = Number.isFinite(item.servings) && item.servings > 0 ? item.servings : 1;
    fluidFromFoodMl += (Number.isFinite(item.fluidMl) ? item.fluidMl : 0) * mult;
    sodiumMg += (Number.isFinite(item.sodiumMg) ? item.sodiumMg : 0) * mult;
    potassiumMg += (Number.isFinite(item.potassiumMg) ? item.potassiumMg : 0) * mult;
    phosphorusMg += (Number.isFinite(item.phosphorusMg) ? item.phosphorusMg : 0) * mult;
    proteinG += (Number.isFinite(item.proteinG) ? item.proteinG : 0) * mult;
  }

  return {
    fluidFromDrinksMl: roundTo(fluidFromDrinksMl, 1),
    fluidFromFoodMl: roundTo(fluidFromFoodMl, 1),
    totalFluidMl: roundTo(fluidFromDrinksMl + fluidFromFoodMl, 1),
    sodiumMg: Math.round(sodiumMg),
    potassiumMg: Math.round(potassiumMg),
    phosphorusMg: Math.round(phosphorusMg),
    proteinG: roundTo(proteinG, 1),
  };
}

/**
 * Computes Hemodialysis weight change (Pre-weight minus Post-weight in kg).
 * Positive number represents weight removed during the session.
 */
export function computeHdWeightChangeKg(
  preWeightKg?: number | null,
  postWeightKg?: number | null
): number | null {
  if (
    preWeightKg == null ||
    postWeightKg == null ||
    !Number.isFinite(preWeightKg) ||
    !Number.isFinite(postWeightKg)
  ) {
    return null;
  }
  return roundTo(preWeightKg - postWeightKg, 2);
}

/**
 * Computes Peritoneal Dialysis Net Ultrafiltration (Drain minus Fill in mL).
 * Positive number represents net fluid removed; negative represents net fluid absorbed.
 */
export function computePdNetUfMl(
  fillVolumeMl?: number | null,
  drainVolumeMl?: number | null
): number | null {
  if (
    fillVolumeMl == null ||
    drainVolumeMl == null ||
    !Number.isFinite(fillVolumeMl) ||
    !Number.isFinite(drainVolumeMl)
  ) {
    return null;
  }
  return Math.round(drainVolumeMl - fillVolumeMl);
}

export function computeTargetPercent(logged: number, target: number | null): number | null {
  if (target == null || !Number.isFinite(target) || target <= 0) {
    return null;
  }
  if (!Number.isFinite(logged) || logged < 0) {
    return 0;
  }
  return Math.round((logged / target) * 100);
}

/**
 * Returns strictly neutral status copy without clinical advice or diagnostic alarms.
 */
export function getNeutralTargetStatus(logged: number, target: number | null): string {
  const pct = computeTargetPercent(logged, target);
  if (pct === null) {
    return 'No daily target entered yet';
  }
  return `${pct}% of your daily target logged`;
}

export function hasAnyTargetsSet(targets: {
  dailyFluidMl: number | null;
  sodiumMg: number | null;
  potassiumMg: number | null;
  phosphorusMg: number | null;
  proteinG: number | null;
  dryWeightKg: number | null;
}): boolean {
  return (
    targets.dailyFluidMl !== null ||
    targets.sodiumMg !== null ||
    targets.potassiumMg !== null ||
    targets.phosphorusMg !== null ||
    targets.proteinG !== null ||
    targets.dryWeightKg !== null
  );
}
