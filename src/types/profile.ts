export type BlockingProfile = {
  id: string;
  name: string;
  blockedPackages: string[];
  durationMinutes: number | null; // null = locked until NFC/manual unlock
  tagIds: string[];
};

export const DEFAULT_PROFILE: BlockingProfile = {
  id: 'default',
  name: 'Default',
  blockedPackages: [],
  durationMinutes: null, // until NFC default
  tagIds: [],
};

export const DURATION_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: '1 min (Test)', minutes: 1 },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '1 hour', minutes: 60 },
  { label: 'Until NFC Unlock', minutes: null },
];