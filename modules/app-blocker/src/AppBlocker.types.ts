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
