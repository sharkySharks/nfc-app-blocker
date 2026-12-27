export type LockStateChangePayload = {
  isLocked: boolean;
};

export type NfcTagScannedPayload = {
  tagId: string;
};

export type AppBlockerModuleEvents = {
  onLockStateChange: (params: LockStateChangePayload) => void;
  onNfcTagScanned: (params: NfcTagScannedPayload) => void;
};

export type InstalledApp = {
  label: string;
  packageName: string;
}

export type LockStatus = {
  isLocked: boolean;
  blockedPackages: string[];
  endTimeWallClockMs: number | null;
}