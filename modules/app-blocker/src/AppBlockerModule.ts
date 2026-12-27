import { NativeModule, requireNativeModule } from 'expo';

import { AppBlockerModuleEvents } from './AppBlocker.types';

declare class AppBlockerModule extends NativeModule<AppBlockerModuleEvents> {
  startBlocking(packageNames: string[], durationMs: number): Promise<boolean>;
  stopBlocking(): Promise<boolean>;
  hasUsageStatsPermission(): Promise<boolean>;
  openUsageStatsSettings(): Promise<void>;
  hasOverlayPermission(): Promise<boolean>;
  openOverlaySettings(): Promise<void>;
}

export default requireNativeModule<AppBlockerModule>('AppBlocker');
