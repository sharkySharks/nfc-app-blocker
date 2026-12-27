import { registerWebModule, NativeModule } from 'expo';

import { AppBlockerModuleEvents } from './AppBlocker.types';

class AppBlockerModule extends NativeModule<AppBlockerModuleEvents> {
  async startBlocking(packageNames: string[]): Promise<boolean> {
    this.emit('onLockStateChange', { isLocked: true });
    return true;
  }

  async stopBlocking(): Promise<boolean> {
    this.emit('onLockStateChange', { isLocked: false });
    return true;
  }
  async hasUsageStatsPermission(): Promise<boolean> {
    return true;
  }
  async openUsageStatsSettings(): Promise<void> {}
  async hasOverlayPermission(): Promise<boolean> {
    return true;
  }
  async openOverlaySettings(): Promise<void> {}
}

export default registerWebModule(AppBlockerModule, 'AppBlockerModule');
