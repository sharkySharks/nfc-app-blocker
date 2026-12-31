import { NativeModule, requireNativeModule } from 'expo';

import { AppBlockerModuleEvents, InstalledApp, LockStatus } from './AppBlocker.types';

declare class AppBlockerModule extends NativeModule<AppBlockerModuleEvents> {
  startBlocking(packageNames: string[], durationMs: number | null): Promise<boolean>;
  stopBlocking(): Promise<boolean>;
  getLockStatus(): Promise<LockStatus>;
  hasUsageStatsPermission(): Promise<boolean>;
  openUsageStatsSettings(): Promise<void>;
  hasOverlayPermission(): Promise<boolean>;
  openOverlaySettings(): Promise<void>;
  getInstalledApps(): Promise<InstalledApp[]>;
  isNfcAvailable(): boolean;
  isNfcEnabled(): boolean;
  startNfcScan(): boolean;
  stopNfcScan(): boolean;
}

export default requireNativeModule<AppBlockerModule>('AppBlocker');
