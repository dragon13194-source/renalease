import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface HealthConnectAvailability {
  available: boolean;
  status: 'available' | 'update_required' | 'unavailable' | 'web';
  hasPermissions: boolean;
  grantedCount: number;
  requiredCount: number;
}

export interface HealthConnectPermissionResult {
  granted: boolean;
  grantedCount?: number;
  requiredCount?: number;
  status?: string;
}

export interface HealthConnectWeightItem {
  id: string;
  timestamp: string;
  weightKg: number;
  source: string;
}

export interface HealthConnectBpItem {
  id: string;
  timestamp: string;
  systolic: number;
  diastolic: number;
  source: string;
}

export interface HealthConnectHrItem {
  id: string;
  timestamp: string;
  bpm: number;
  minBpm: number;
  maxBpm: number;
  source: string;
}

export interface HealthConnectHydrationItem {
  id: string;
  timestamp: string;
  volumeMl: number;
  source: string;
}

export interface HealthConnectSyncResult {
  syncedAt: string;
  weights: HealthConnectWeightItem[];
  bloodPressures: HealthConnectBpItem[];
  heartRates: HealthConnectHrItem[];
  hydrations: HealthConnectHydrationItem[];
}

export interface HealthConnectPluginInterface {
  checkAvailability(): Promise<HealthConnectAvailability>;
  requestPermissions(): Promise<HealthConnectPermissionResult>;
  syncFromHealthConnect(): Promise<HealthConnectSyncResult>;
  writeHydration(options: { volumeMl: number; timestamp: number }): Promise<{ written: boolean }>;
}

export interface PendingQuickLogEntry {
  id: string;
  date: string;
  timestamp: string;
  label: string;
  amountMl: number;
  syncedToHealthConnect?: boolean;
}

export interface QuickLogNotificationPluginInterface {
  checkPermission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<{ granted: boolean }>;
  updateState(options: {
    totalMl: number;
    targetMl: number | null;
    unitSystem: 'imperial' | 'metric';
    pinned: boolean;
    reminderIntervalHours: number;
    presetsMl: [number, number, number];
  }): Promise<{ updated: boolean; notificationActive: boolean; permissionGranted: boolean }>;
  sendTestNotification(): Promise<{ sent: boolean; reason?: string }>;
  drainPendingFluidLogs(): Promise<{ entries: PendingQuickLogEntry[] }>;
  addListener(
    eventName: 'fluidQuickLogged',
    listenerFunc: (entry: PendingQuickLogEntry) => void
  ): Promise<PluginListenerHandle>;
}

export const HealthConnect = registerPlugin<HealthConnectPluginInterface>('HealthConnect');
export const QuickLogNotification =
  registerPlugin<QuickLogNotificationPluginInterface>('QuickLogNotification');

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}
