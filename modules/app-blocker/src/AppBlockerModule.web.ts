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
}

export default registerWebModule(AppBlockerModule, 'AppBlockerModule');
