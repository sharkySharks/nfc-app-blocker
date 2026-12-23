import { NativeModule, requireNativeModule } from 'expo';

import { AppBlockerModuleEvents } from './AppBlocker.types';

declare class AppBlockerModule extends NativeModule<AppBlockerModuleEvents> {
  startBlocking(packageNames: string[]): Promise<boolean>;
  stopBlocking(): Promise<boolean>;
}

export default requireNativeModule<AppBlockerModule>('AppBlocker');
