import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { BlockingProfile, DEFAULT_PROFILE } from '../types/profile';

export const PROFILES_STORAGE_KEY = '@blocking_profiles_v1';
export const ACTIVE_ID_STORAGE_KEY = '@active_profile_id_v1';

export function useProfiles() {
  const [profiles, setProfiles] = useState<BlockingProfile[]>([DEFAULT_PROFILE]);

  const profile = profiles[0] ?? DEFAULT_PROFILE;

  useEffect(() => {
    AsyncStorage.getItem(PROFILES_STORAGE_KEY)
      .then((data) => {
        if (data) {
          const parsed = JSON.parse(data);
          const list: BlockingProfile[] = Array.isArray(parsed) ? parsed : [parsed];
          if (list.length > 0) {
            setProfiles(list.map((p) => ({ ...DEFAULT_PROFILE, ...p })));
          }
        }
      })
      .catch((err) => console.error('Failed to load profiles:', err));
  }, []);

  const updateProfile = (updates: Partial<BlockingProfile>) => {
    setProfiles((prev) => {
      const next = prev.map((p, index) =>
        index === 0 ? { ...p, ...updates } : p
      );
      AsyncStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next)).catch(
        (err) => console.error('Failed to save profiles:', err)
      );
      return next;
    });
  };

  const hydrateLockedPackages = (lockedPackages: string[]) => {
    if (lockedPackages.length === 0) return;
    setProfiles((prev) =>
      prev.map((p, index) =>
        index === 0 ? { ...p, blockedPackages: lockedPackages } : p
      )
    );
  };

  return { profile, updateProfile, hydrateLockedPackages };
}
