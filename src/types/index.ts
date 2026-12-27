export type DisplayMode = 'standard' | 'hc-dark' | 'hc-light';
export type UnitSystem = 'imperial' | 'metric';
export type Modality = 'HD' | 'PD';
export type NavTab = 'today' | 'dialysis' | 'labs' | 'profile';
export type BinderMealKey = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface CareTeamTargets {
  dailyFluidMl: number | null;
  sodiumMg: number | null;
  potassiumMg: number | null;
  phosphorusMg: number | null;
  proteinG: number | null;
  dryWeightKg: number | null;
}

export interface PatientProfile {
  displayName: string;
  modality: Modality;
  unitSystem: UnitSystem;
  displayMode: DisplayMode;
  disclaimerAccepted: boolean;
  disclaimerAcceptedAt: string | null;
  onboardingCompleted: boolean;
  emergencyContactName: string;
  emergencyContactPhone: string;
  dialysisCenterName: string;
  dialysisCenterPhone: string;
  allergies: string;
  accessType: string;
}

export interface FluidLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  label: string;
  amountMl: number;
  externalId?: string;
  source?: string;
}

export interface SyncedVitalEntry {
  id: string;
  externalId: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  type: 'weight' | 'bp' | 'heartRate';
  weightKg?: number;
  systolic?: number;
  diastolic?: number;
  bpm?: number;
  minBpm?: number;
  maxBpm?: number;
  source: string;
}

export interface WatchQuickLogSettings {
  pinned: boolean;
  reminderIntervalHours: 0 | 2 | 3;
  presetsOz: [number, number, number];
  presetsMl: [number, number, number];
}

export interface HealthConnectMeta {
  lastSyncedAt: string | null;
  lastSyncSummary: string | null;
}

export interface FoodLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  name: string;
  servingLabel: string;
  servings: number;
  sodiumMg: number;
  potassiumMg: number;
  phosphorusMg: number;
  proteinG: number;
  fluidMl: number;
}

export interface DailyCheckState {
  morningWeightDone: boolean;
  bindersWithMealsDone: boolean;
  dailyFluidCheckDone: boolean;
  binders: Record<BinderMealKey, boolean>;
}

export type AccessSiteStatus =
  | 'normal'
  | 'bruising'
  | 'redness'
  | 'swelling'
  | 'slow-clotting'
  | 'other';

export type PdSolutionStrength = '1.5%' | '2.5%' | '4.25%';

export type PdEffluentClarity =
  | 'clear'
  | 'slightly-cloudy'
  | 'cloudy'
  | 'fibrin'
  | 'pink-tinged';

export interface DialysisSession {
  id: string;
  modality: Modality;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  symptoms: string[];
  notes: string;

  // HD fields
  durationMinutes?: number;
  preWeightKg?: number;
  postWeightKg?: number;
  preSystolic?: number;
  preDiastolic?: number;
  postSystolic?: number;
  postDiastolic?: number;
  ufRemovedMl?: number;
  accessSiteCheck?: AccessSiteStatus;
  accessSiteNote?: string;

  // PD fields
  exchangeTime?: string;
  solutionStrength?: PdSolutionStrength;
  fillVolumeMl?: number;
  drainVolumeMl?: number;
  netUfMl?: number;
  effluentClarity?: PdEffluentClarity;
}

export interface LabEntry {
  id: string;
  date: string; // YYYY-MM-DD
  potassium: number | null; // mEq/L
  phosphorus: number | null; // mg/dL
  albumin: number | null; // g/dL
  hemoglobin: number | null; // g/dL
  egfr: number | null; // mL/min/1.73m2
  pth: number | null; // pg/mL
  ktv: number | null; // Kt/V ratio
  notes: string;
}

export type MedCategory =
  | 'Phosphate Binder'
  | 'Blood Pressure'
  | 'Vitamin / Mineral'
  | 'Iron / Anemia'
  | 'Other';

export interface MedicationEntry {
  id: string;
  name: string;
  dosage: string;
  schedule: string;
  category: MedCategory;
  holdOnDialysisDay: boolean;
  notes: string;
}

export interface RenalEaseState {
  schemaVersion: number;
  profile: PatientProfile;
  targets: CareTeamTargets;
  fluidLogs: FluidLogEntry[];
  foodLogs: FoodLogEntry[];
  dailyChecks: Record<string, DailyCheckState>;
  dialysisSessions: DialysisSession[];
  labEntries: LabEntry[];
  medications: MedicationEntry[];
  syncedVitals: SyncedVitalEntry[];
  watchQuickLog: WatchQuickLogSettings;
  healthConnect: HealthConnectMeta;
}

export interface UndoItem {
  id: string;
  message: string;
  previousState: RenalEaseState;
  createdAt: number;
}

export interface RenalFoodItem {
  id: string;
  name: string;
  category:
    | 'Protein'
    | 'Fruit'
    | 'Vegetable'
    | 'Grain'
    | 'Dairy & Alt'
    | 'Beverage & Soup'
    | 'Snack & Side';
  servingLabel: string;
  sodiumMg: number;
  potassiumMg: number;
  phosphorusMg: number;
  proteinG: number;
  fluidMl: number;
}

export interface DailyTotals {
  fluidFromDrinksMl: number;
  fluidFromFoodMl: number;
  totalFluidMl: number;
  sodiumMg: number;
  potassiumMg: number;
  phosphorusMg: number;
  proteinG: number;
}
